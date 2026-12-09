import {randomUUID} from 'node:crypto';
import {AppError,required} from '../errors.mjs';

const active=['granted','review','blocked'];
const overlap=(a,b)=>a.includes('script:@structure')||b.includes('script:@structure')||a.some(k=>b.includes(k));
export const WORK_TOOLS=[{name:'work_reserve',description:'Organize a vez da desenvolvedora que está consultando você. Reserve antes de orientar programação: shareId e ids (IDs reais separados por vírgula, até 20; use @structure sozinho para criar objetos/modelos) do catálogo; label é o sistema, por exemplo Inventário. Conflitos entram na fila automaticamente. Não altera o jogo. Só consultas de tarefa principal podem reservar.',inputSchema:{type:'object',properties:{shareId:{type:'string',maxLength:100},ids:{type:'string',maxLength:4000},label:{type:'string',maxLength:120},requestId:{type:'string',maxLength:100}},required:['shareId','ids','label','requestId'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}}];

// Work reservations coordinate planning. Native CAS/write leases remain mandatory.
export class WorkQueue {
  constructor(studio){
    this.studio=studio;this.database=studio.database;this.db=this.database.db;
    this.db.exec(`CREATE TABLE IF NOT EXISTS work_queue(id TEXT PRIMARY KEY,member TEXT NOT NULL,task TEXT NOT NULL,root TEXT NOT NULL,boot TEXT NOT NULL,generation INTEGER NOT NULL,share TEXT NOT NULL,label TEXT NOT NULL,keys TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS task_phases(task TEXT PRIMARY KEY,resume_of TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS work_queue_status ON work_queue(status,created);
      CREATE TABLE IF NOT EXISTS work_requests(id TEXT PRIMARY KEY,payload TEXT NOT NULL,reservation TEXT NOT NULL);`);
  }
  rows(){return this.db.prepare("SELECT * FROM work_queue WHERE status IN ('waiting','granted','review','blocked') ORDER BY rowid").all();}
  operations(row){return this.studio.gateway?.store.db.prepare("SELECT id,status,resource,metadata FROM write_operations WHERE json_extract(metadata,'$.team.workId')=?").all(row.id)??[];}
  uncertain(row){return this.operations(row).some(o=>['applying','uncertain'].includes(o.status));}
  request({member,boot,task},share,label,items,requestId){
    required(label,'Sistema',120);required(requestId,'Identificador',100);
    if(task.kind!=='main'||task.status!=='running')throw new AppError('Só uma tarefa principal ativa pode reservar.',409);
    this.studio.ready(share);
    const pending=this.studio.gateway?.store.db.prepare("SELECT metadata FROM write_operations WHERE status IN ('applying','uncertain')").all()??[];
    if(pending.some(o=>items.some(i=>i.path===JSON.parse(o.metadata).path)))throw new AppError('Recurso com escrita em andamento ou resultado incerto; a vez não pode ser concedida.',409);
    const keys=[...new Set(['system:'+label.normalize('NFKD').replace(/\p{M}/gu,'').trim().toLowerCase(),...items.flatMap(i=>['script:'+i.id,'path:'+i.path])])].sort();
    const payload=JSON.stringify({task:task.id,share,label,keys}),id=member.id+':'+requestId;
    this.reconcile();
    const result=this.database.transaction(()=>{
      const old=this.db.prepare('SELECT * FROM work_requests WHERE id=?').get(id);
      if(old){if(old.payload!==payload)throw new AppError('Identificador já usado por outra reserva.',409);return this.db.prepare('SELECT * FROM work_queue WHERE id=?').get(old.reservation);}
      const current=this.rows().find(r=>r.task===task.id&&[...active,'waiting'].includes(r.status));
      if(current){if(current.share!==share||!JSON.parse(current.keys).includes('script:@structure')&&!items.every(i=>JSON.parse(current.keys).includes('script:'+i.id)))throw new AppError('Planeje todos os recursos em uma única reserva; conclua a etapa atual antes de ampliar.',409);this.db.prepare('INSERT INTO work_requests VALUES (?,?,?)').run(id,payload,current.id);return current;}
      const row={id:randomUUID(),member:member.id,task:task.id,root:task.root,boot,generation:task.generation,share,label:label.trim(),keys:JSON.stringify(keys),status:'waiting',created:this.database.clock(),expires:0};
      const conflicts=this.rows().some(r=>(active.includes(r.status)||r.status==='waiting')&&(r.share===share||r.status==='blocked')&&overlap(keys,JSON.parse(r.keys)));
      if(!conflicts){row.status='granted';row.expires=this.database.clock()+900000;}
      this.db.prepare('INSERT INTO work_queue VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(...Object.values(row));this.db.prepare('INSERT INTO work_requests VALUES (?,?,?)').run(id,payload,row.id);return row;
    });this.studio.changed();return this.public(result);
  }
  forTask(task){return this.rows().find(r=>r.task===task&&[...active,'waiting'].includes(r.status));}
  public(row){
    if(!row)return null;
    const instructions={waiting:'Aguarde sua vez. Não prepare código; o programa retomará a tarefa com nova consulta e leitura após liberar.',granted:'Reserva temporária concedida. Leia a fonte atual antes de propor.',review:'Proposta aguardando revisão humana; o recurso permanece reservado.',blocked:'Escrita em andamento ou resultado incerto. Não prepare nem aplique outra alteração.',expired:'Reserva expirada; a proposta antiga não pode ser aplicada.',released:'Etapa concluída e recurso liberado.',canceled:'Reserva cancelada; consulte a coordenadora antes de iniciar outra etapa.'};
    const waitingDraft=row.status==='blocked'&&this.operations(row).some(o=>o.status==='uncertain'&&JSON.parse(o.metadata).phase==='draft-awaiting-commit');
    return{id:row.id,label:row.label,status:row.status,waitingDraft,expires:row.expires,waiting:row.status==='waiting',instruction:waitingDraft?'Draft aguarda commit no Studio. A conferência e a retomada são automáticas; não repita a escrita.':instructions[row.status]??'Reserva indisponível.'};
  }
  assert(id,task,share,script){const row=this.db.prepare('SELECT * FROM work_queue WHERE id=?').get(id);if(row?.status==='blocked')throw new AppError('Resultado incerto: recurso continua bloqueado, sem liberação automática.',409);if(!row||row.task!==task||row.share!==share||!active.includes(row.status)||row.status==='blocked'||row.expires<=this.database.clock()||!JSON.parse(row.keys).includes('script:'+script)&&!JSON.parse(row.keys).includes('script:@structure'))throw new AppError('Reserva de trabalho encerrada ou aguardando a vez. Solicite nova etapa.',409);return row;}
  park(member,boot,taskId){return this.database.transaction(()=>{const task=this.database.ownedTask(member,taskId,boot),row=this.forTask(taskId);if(task.status==='waiting-resource')return{waiting:true};const drafted=row&&this.operations(row).some(o=>['uncertain','committed'].includes(o.status)&&JSON.parse(o.metadata).editorProof);if(task.status!=='running'||row?.status!=='waiting'&&!drafted)throw new AppError('Tarefa sem espera de recurso.',409);this.db.prepare("UPDATE tasks SET status='waiting-resource',updated=? WHERE id=?").run(this.database.clock(),taskId);if(drafted)this.db.prepare("UPDATE work_queue SET status='blocked' WHERE id=?").run(row.id);this.database.event(member.id,'task');return{waiting:true};});}
  reconcile(){
    let changes=0;this.database.transaction(()=>{
      const now=this.database.clock();
      for(const row of this.rows().filter(r=>[...active,'waiting'].includes(r.status))){
        const member=this.db.prepare('SELECT * FROM members WHERE id=?').get(row.member),task=this.db.prepare('SELECT * FROM tasks WHERE id=?').get(row.task),ops=this.operations(row);
        let status=row.status==='blocked'?'granted':row.status;
        if(this.uncertain(row))status='blocked';
        else if(row.share!==this.studio.share?.id||!member||member.revoked||member.boot!==row.boot||member.generation!==row.generation||!member.seen||now-member.seen>=45000||!task||['failed','interrupted'].includes(task.status))status='canceled';
        else if(task.status==='waiting-resource'&&ops.some(o=>JSON.parse(o.metadata).editorProof)&&ops.every(o=>o.status==='committed'))status=this.studio.gateway?.construction?.state().enabled?'waiting':'blocked';
        else if(row.status!=='waiting'&&row.expires<=now)status='expired';
        else if(task.status==='completed')status=ops.some(o=>o.status==='prepared')?'review':'released';
        if(status!==row.status){this.db.prepare('UPDATE work_queue SET status=? WHERE id=?').run(status,row.id);changes++;if(['canceled','expired'].includes(status)&&task?.status==='waiting-resource')this.db.prepare("UPDATE tasks SET status='interrupted',error='Reserva encerrada; confira o histórico antes de reenviar.' WHERE id=?").run(task.id);}
      }
      const rows=this.rows();for(const row of rows.filter(r=>r.status==='waiting')){
        // Earlier overlapping waiters have priority, including an unparked in-flight turn.
        if(rows.some(r=>r.id!==row.id&&(r.share===row.share||r.status==='blocked')&&(active.includes(r.status)||r.status==='waiting'&&rows.indexOf(r)<rows.indexOf(row))&&overlap(JSON.parse(r.keys),JSON.parse(row.keys))))continue;
        const task=this.db.prepare('SELECT * FROM tasks WHERE id=?').get(row.task);if(task?.status!=='waiting-resource')continue;
        const id=randomUUID();this.db.prepare("UPDATE tasks SET status='resumed',updated=? WHERE id=?").run(now,task.id);
        this.db.prepare("INSERT INTO tasks(id,owner,kind,question,status,root,created,updated) VALUES (?,?, 'main',?,'queued',?,?,?)").run(id,task.owner,task.question,task.root,now,now);
        this.db.prepare('INSERT INTO task_phases VALUES (?,?)').run(id,task.id);this.db.prepare("UPDATE work_queue SET task=?,status='granted',expires=? WHERE id=?").run(id,now+900000,row.id);
        row.task=id;row.status='granted';row.expires=now+900000;this.database.event(task.owner,'task');changes++;
      }
      if(changes)this.database.event('all','reservations');
    });if(changes)this.studio.notify();return changes;
  }
  state(){const names=new Map(this.database.roster().map(m=>[m.id,m.name])),rows=this.rows();return rows.map((r,index)=>({...this.public(r),memberId:r.member,author:names.get(r.member)??'Integrante desconectado',resources:JSON.parse(r.keys).filter(k=>k.startsWith('script:')).map(k=>k.slice(7)),position:r.status==='waiting'?1+rows.slice(0,index).filter(w=>w.status==='waiting'&&w.share===r.share&&overlap(JSON.parse(w.keys),JSON.parse(r.keys))).length:0}));}
}

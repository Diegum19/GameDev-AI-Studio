import { resolve } from 'node:path';
import { CodexClient } from './codex.mjs';

export class Orchestrator {
  constructor(store, dataDir, publish, client = new CodexClient()) {
    this.store=store;this.dataDir=dataDir;this.publish=publish;this.client=client;
    this.queues=new Map();this.active=0;this.status='disconnected';
    this.client.on('notification',message=>{
      if(message.method==='item/agentMessage/delta') {
        const thread=message.params?.threadId;
        const row=this.store.db.prepare('SELECT conversation FROM sessions WHERE thread=?').get(thread);
        if(row)this.publish('delta',{conversation:row.conversation,text:message.params.delta});
      }
    });
  }
  async connect(){
    this.status='connecting';this.publish('state',{});
    try{this.account=await this.client.account();this.status=this.account.type==='chatgpt'?'connected':'login-required';return {status:this.status,account:this.account};}
    catch(e){this.status='disconnected';throw e;}
    finally{this.publish('state',{});}
  }
  enqueue(conversation,action) {
    const previous=this.queues.get(conversation)??Promise.resolve();
    const next=previous.catch(()=>{}).then(action);
    this.queues.set(conversation,next);
    next.finally(()=>{if(this.queues.get(conversation)===next)this.queues.delete(conversation);}).catch(()=>{});
    return next;
  }
  async say(conversation,role,text,correlation) {
    return this.enqueue(conversation,async()=>{
      const thread=await this.client.thread({existing:this.store.getSession(conversation),role,workspace:resolve(this.dataDir,'workspaces',conversation)});
      this.store.setSession(conversation,thread);
      const answer=await this.client.say(thread,text);
      this.store.addMessage(conversation,role,answer,correlation);
      this.publish('state',{});
      return answer;
    });
  }
  async run({conversation,text,consult,sharedBrief,requestId}) {
    this.active++;this.publish('state',{});
    try{
      if(this.status!=='connected')await this.connect();
      if(this.status!=='connected')throw new Error('Conecte uma conta ChatGPT no Codex antes de conversar.');
      let context='';
      if(conversation==='private' && consult) {
        // Apenas o resumo aprovado é compartilhado. O chat privado completo não é encaminhado.
        this.store.addMessage('general','Desenvolvedora',sharedBrief,requestId);
        this.publish('state',{});
        const decision=await this.say('general','Coordenadora',`Consulta da desenvolvedora:\n${sharedBrief}\nOriente em até três parágrafos. Apenas planejamento.`,requestId);
        context=`Contexto da consulta compartilhada, já autorizada pelo humano:\n${decision}\n\n`;
      }
      await this.say(conversation,conversation==='general'?'Coordenadora':'Desenvolvedora',`${context}Mensagem do humano:\n${text}`,requestId);
      this.store.finishJob(requestId);
    }catch(e){this.store.finishJob(requestId,e.message);}
    finally{this.active--;this.publish('state',{});}
  }
  async close(){await this.client.close();}
}

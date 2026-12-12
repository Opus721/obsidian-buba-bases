import {getLanguage,Notice} from 'obsidian';

export function discussionName(comment,displayedAuthor,fallback){
  if(comment.source!==undefined||comment.provenanceUnknown===true)return displayedAuthor??fallback;
  const name=comment.author?.name;
  if(!name)return displayedAuthor??fallback;
  return comment.author.role?name+' · '+comment.author.role:name;
}

export function discussionIdentity(comment,name){
  const source=comment.source;
  const identity=source===undefined
    ? (comment.provenanceUnknown?null:comment.author?.id??comment.person)
    : (source?.author?.id?[source.kind,source.workspace,source.author.id].join('/'):null);
  return identity?name+' · '+identity:name;
}

export function renderDiscussionReactions(parent,host,comment){
  const react=host.storage.reactToComment;
  const groups=new Map();
  for(const {emoji,person} of comment.reactions??[]){
    if(typeof emoji!=='string'||typeof person!=='string')continue;
    if(!groups.has(emoji))groups.set(emoji,new Set());
    groups.get(emoji).add(person);
  }
  if(react&&!groups.has('👍'))groups.set('👍',new Set());
  if(!groups.size)return;
  const label=getLanguage().startsWith('ru')?'Реакции':'Reactions';
  const bar=parent.createDiv({attr:{role:'group','aria-label':label}});
  for(const [emoji,people] of groups){
    const text=people.size?emoji+' '+people.size:emoji;
    if(!react){bar.createSpan({text});continue;}
    const active=people.has(host.viewerId);
    const button=bar.createEl('button',{type:'button',text,attr:{'aria-pressed':String(active)}});
    button.onclick=async()=>{
      button.disabled=true;
      try{await react(host.path(),comment.id,emoji,!active);}
      catch(error){new Notice(error.message);}
      finally{button.disabled=false;}
    };
  }
}

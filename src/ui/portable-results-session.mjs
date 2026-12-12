// A Results panel survives its own save and redraw. Each write still starts from a displayed, verified revision.
export function bindPortableResults(read,refresh,report){
  const opened=read();
  let revision=opened.revision;
  let pending=null, queued;
  const sameView=()=>opened.viewIsCurrent()&&read().instance===opened.instance;
  const current=()=>sameView()&&(pending!==null||read().active()&&read().revision===revision);

  async function saveLimits(){
    while(sameView()&&queued!==undefined){
      const limit=queued;
      queued=undefined;
      const options=read();
      if(!options.active()||options.revision!==revision||!options.results.canWrite())return;
      if(options.results.limit()===limit)continue;
      const commit=await options.results.setLimit(limit);
      if(!commit?.head||!sameView()||read().revision.doc.head!==commit.head)return;
      revision=read().revision;
      refresh();
    }
  }

  return {
    current,
    canWrite:()=>sameView()&&read().results.canWrite(),
    total:()=>read().results.total(),
    limit:()=>read().results.limit(),
    setLimit(limit){
      if(!current()||!read().results.canWrite())return false;
      queued=limit;
      pending??=Promise.resolve().then(saveLimits).catch(report).finally(()=>{
        queued=undefined;
        pending=null;
        refresh();
      });
      return true;
    },
    async copy(){
      await pending;
      if(current())return read().results.copy();
    },
    actions:opened.results.actions,
  };
}

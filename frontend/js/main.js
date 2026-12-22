/* Global behaviour: close dialogs by clicking the backdrop */
document.addEventListener('click',e=>{if(e.target.tagName==='DIALOG')e.target.close()});

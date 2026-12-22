/* Shared UI helpers: messages, toasts, badges, form validation */
window.UI={
esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
badge(s){const c={reserved:' w',cancelled:' x',Unread:' w','Sold out':' x',Read:' g'}[s]||'';return `<span class="badge${c}">${s.charAt(0).toUpperCase()+s.slice(1)}</span>`},
menuCard(i){return `<article class="card"><img src="${this.esc(i.image_url||'images/placeholder.svg')}" alt="${this.esc(i.name)}" width="400" height="300" loading="lazy"><div><h3><a href="item.html?id=${i.id}">${this.esc(i.name)}</a></h3><p>${i.section}</p><p><span class="price">$${i.price}</span> ${this.badge(i.available?'Available':'Sold out')}</p><a class="btn sm" href="item.html?id=${i.id}">View details</a></div></article>`},
msg(el,html,type='ok'){el.className='msg '+type;el.innerHTML=html;el.hidden=false},
toast(text,type='ok'){const t=document.createElement('div');t.className='toast '+type;t.setAttribute('role','status');t.textContent=text;document.body.append(t);setTimeout(()=>t.remove(),3500)},
setErr(f,m){f.setAttribute('aria-invalid','true');const p=document.createElement('span');p.className='field-error';p.setAttribute('role','alert');p.textContent=m;f.insertAdjacentElement('afterend',p)},
clear(f){if(!f.removeAttribute)return;f.removeAttribute('aria-invalid');const n=f.nextElementSibling;if(n&&n.classList.contains('field-error'))n.remove()},
validate(form){form.noValidate=true;let first=null;
form.querySelectorAll('input,select,textarea').forEach(f=>{this.clear(f);if(f.disabled||f.type==='radio'||f.type==='checkbox')return;
const v=f.validity;let m='';
if(v.valueMissing)m='This field is required.';
else if(v.typeMismatch)m='Enter a valid '+(f.type==='email'?'email address.':'value.');
else if(v.patternMismatch)m=f.title||'Invalid format.';
else if(v.rangeUnderflow)m=f.type==='date'?'Choose today or a later date.':'Value is too small.';
if(m){this.setErr(f,m);first=first||f}});
if(first)first.focus();return !first}};
document.addEventListener('input',e=>UI.clear(e.target));

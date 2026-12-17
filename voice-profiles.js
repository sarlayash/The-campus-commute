(()=>{
 const select=document.getElementById('voiceProfile'); if(!select)return;
 const voice=()=>document.getElementById('voice')?.value||'en';
 const profiles={en:[['aarav','Aarav · Indian male'],['kabir','Kabir · Indian male'],['priya','Priya · Indian female'],['ananya','Ananya · Indian female']],hi:[['aarav','आरव · भारतीय पुरुष आवाज़'],['kabir','कबीर · भारतीय पुरुष आवाज़'],['priya','प्रिया · भारतीय महिला आवाज़'],['ananya','अनन्या · भारतीय महिला आवाज़']]};
 let available=[];
 const status=document.createElement('small');status.id='voiceStatus';status.className='voice-status';select.insertAdjacentElement('afterend',status);
 function refresh(){const lang=voice()==='hi'?'hi':'en';const all=('speechSynthesis'in window?speechSynthesis.getVoices():[]).filter(v=>v.lang.toLowerCase().startsWith(lang));const indian=all.filter(v=>/india|en-in|hi-in|ravi|heera|neerja|google.*india|microsoft.*india/i.test(v.name+' '+v.lang));available=[...indian,...all.filter(v=>!indian.includes(v))].slice(0,4);select.replaceChildren();profiles[lang].forEach(([id,label],i)=>{const o=new Option(label,id);if(available[i])o.dataset.voice=available[i].name;else{o.disabled=true;o.textContent+=' · unavailable'}select.add(o)});selectedVoiceName=select.selectedOptions[0]?.dataset.voice||'';status.textContent=available.length?'Device voice engine ready · preview a profile before play':'No compatible Indian voice pack found. Install one in device settings, then reload.';}
 select.addEventListener('change',()=>{selectedVoiceName=select.selectedOptions[0]?.dataset.voice||''});document.getElementById('voice')?.addEventListener('change',refresh);refresh();if('speechSynthesis'in window)speechSynthesis.addEventListener('voiceschanged',refresh);
})();


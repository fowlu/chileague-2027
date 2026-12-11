// Pin verified from the Google Maps listing linked by the official campus page.
// This is a campus location, not a declared event entrance or check-in gate.
(()=>{
 const campus=[-7.2795703,112.8082153],maps=new Map();let queued=false;
 function mount(){queued=false;if(!window.L)return;
  for(const [el,state]of maps)if(!el.isConnected){state.resize.disconnect();state.map.remove();maps.delete(el)}
  document.querySelectorAll('[data-campus-map]').forEach(el=>{if(maps.has(el))return;
   const map=L.map(el,{scrollWheelZoom:false,attributionControl:false}).setView(campus,16);
   L.control.attribution({position:'bottomleft'}).addTo(map);
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'}).addTo(map);
   L.circleMarker(campus,{radius:11,color:'#fff',weight:4,fillColor:'#e99809',fillOpacity:1}).addTo(map).bindPopup('<strong>Cita Hati East Campus</strong><br>Pakuwon City · Surabaya').openPopup();
   const resize=new ResizeObserver(()=>map.invalidateSize({pan:false}));resize.observe(el);maps.set(el,{map,resize});
  });
 }
 const observer=new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(mount)}});observer.observe(document.body,{childList:true,subtree:true});mount();
})();

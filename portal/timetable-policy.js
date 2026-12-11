export function validateTimetable(rows){
 if(!Array.isArray(rows)||rows.length>100)throw Error('Use up to 100 timetable entries per branch.');
 const ids=new Set(),date=v=>/^20\d{2}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 const text=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('Timetable text is too long or invalid.');return v.trim();};
 return rows.map(r=>{
  const id=r.id||crypto.randomUUID();if(typeof id!=='string'||id.length>80||ids.has(id))throw Error('Timetable entries need unique identifiers.');ids.add(id);
  const title=text(r.title,160),startDate=text(r.startDate,10),endDate=text(r.endDate||'',10),startTime=text(r.startTime||'',5),endTime=text(r.endTime||'',5);
  if(!title||!date(startDate)||(endDate&&!date(endDate)))throw Error('Enter a title and valid calendar dates.');
  if((endDate&&endDate<startDate)||[startTime,endTime].some(t=>t&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))throw Error('Check the date order and 24-hour times.');
  if(endTime&&!startTime)throw Error('Enter a start time before entering an end time.');
  if(endTime&&(endDate||startDate)===startDate&&endTime<startTime)throw Error('The end must follow the start; use an end date for overnight events.');
  const status=r.status||'confirmed';if(!['confirmed','tentative','cancelled'].includes(status))throw Error('Select a valid timetable status.');
  return {id,title,startDate,endDate,startTime,endTime,status,location:text(r.location||'',240),details:text(r.details||'',1200)};
 }).sort((a,b)=>a.startDate.localeCompare(b.startDate)||(a.startTime||'99').localeCompare(b.startTime||'99')||a.title.localeCompare(b.title));
}

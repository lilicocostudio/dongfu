// 藏寶點的資料（不碰畫面，node 可以直接測）。照片用 tools/eggphotos.mjs 匯入，會自動填 title 和 photo（dongfu/eggs/ 裡的 webp）。
// 沒填 title 或 photo 的點，公開網站不會出現；只有在本機加 ?eggs=1 才用代用圖看位置。
export const REACH=14;   // 走到這麼近（公尺）才點得到
export const EGGS=[   // x 大於 400 的在外府（world.js 的 OX=800 加上外府自己的座標）
 {id:'egg1',pos:[13.5,3.2],h:1.1,title:'',text:'',photo:''},
 {id:'egg2',pos:[-17,5.5],h:1.3,title:'',text:'',photo:''},
 {id:'egg3',pos:[9.5,14.5],h:.9,title:'',text:'',photo:''},
 {id:'egg4',pos:[-5,-20.5],h:1.2,title:'',text:'',photo:''},
 {id:'egg5',pos:[759,-3],h:1.2,title:'',text:'',photo:''},
 {id:'egg6',pos:[748.5,-7],h:1.4,title:'',text:'',photo:''},
 {id:'egg7',pos:[3,-9.5],h:1.6,title:'',text:'',photo:''},
 {id:'egg8',pos:[751,3],h:1.2,title:'',text:'',photo:''}];
export const isReady=e=>!!(e.title&&e.photo);
export const isLocal=h=>h==='localhost'||h==='127.0.0.1';
// 這一頁要放哪些藏寶點
export function activeEggs(list,{host='',query=''}={}){const pv=isLocal(host)&&new URLSearchParams(query).get('eggs')==='1';
 return list.map((e,i)=>isReady(e)?e:pv?{...e,title:'藏寶點 '+(i+1),text:'本機預覽用的代用圖。',photo:'',sample:true}:null).filter(Boolean);}

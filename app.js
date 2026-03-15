/*
GLOBAL
*/

const taskList = document.getElementById("taskList");
const todayEl = document.getElementById("today");
const sheet = document.getElementById("sheet");

const titleInput = document.getElementById("titleInput");
const targetInput = document.getElementById("targetInput");
const freqInput = document.getElementById("freqInput");
const createBtn = document.getElementById("createBtn");
const openSheet = document.getElementById("openSheet");

let today = new Date();

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

todayEl.textContent = today.toDateString();



/*
TARGET DAYS → FORCE DAILY
*/

targetInput.addEventListener("input",()=>{

if(targetInput.value){

freqInput.value="daily";
freqInput.disabled=true;

}else{

freqInput.disabled=false;

}

});



/*
UTILS
*/

const pad = n => String(n).padStart(2,"0");

function dayKey(d){
return `D:${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function monthKey(d){
return `M:${d.getFullYear()}-${pad(d.getMonth()+1)}`;
}

function getWeekKey(date){

const d = new Date(date);

d.setDate(d.getDate()-d.getDay());

const year = d.getFullYear();

const firstSunday = new Date(year,0,1);

const diff = Math.floor((d-firstSunday)/(7*86400000));

return `W:${year}-W${pad(diff+1)}`;

}



function getMarkKey(task,d){

if(task.freq==="daily") return dayKey(d);
if(task.freq==="weekly") return getWeekKey(d);
return monthKey(d);

}



function getPrevKey(task,d){

const x=new Date(d);

if(task.freq==="daily"){
x.setDate(x.getDate()-1);
return dayKey(x);
}

if(task.freq==="weekly"){
x.setDate(x.getDate()-7);
return getWeekKey(x);
}

x.setMonth(x.getMonth()-1);
return monthKey(x);

}



/*
TARGET COMPLETION
*/

function isTaskCompleted(task){

if(task.freq!=="daily") return false;
if(!task.target) return false;

const end = new Date(task.start);

end.setDate(end.getDate()+task.target-1);

return today > end;

}



/*
SAVE
*/

function save(){
localStorage.setItem("tasks",JSON.stringify(tasks));
}



/*
AUTO DATE UPDATE
*/

setInterval(()=>{

const now=new Date();

if(now.toDateString()!==today.toDateString()){

today=now;

todayEl.textContent=today.toDateString();

renderAll();

}

},60000);



/*
DRAWER
*/

openSheet.onclick=(e)=>{
e.stopPropagation();
sheet.classList.add("show");
};



/*
GLOBAL CLICK HANDLER
Handles:
• closing drawer
• closing intensity menus
*/

document.addEventListener("click",(e)=>{

/* CLOSE DRAWER */

if(sheet.classList.contains("show") &&
!sheet.querySelector(".sheet-box").contains(e.target) &&
e.target!==openSheet){

sheet.classList.remove("show");

}

/* CLOSE INTENSITY MENUS */

document.querySelectorAll(".intensity-menu").forEach(menu=>{

if(!menu.parentElement.contains(e.target)){
menu.style.display="none";
}

});

});



/*
CREATE TASK
*/

createBtn.onclick=()=>{

const title=titleInput.value.trim();
const freq=freqInput.value;
const target=parseInt(targetInput.value)||null;

if(!title) return alert("Enter title");

tasks.push({
id:Date.now(),
title,
freq,
target,
start:new Date(),
cur:0,
max:0,
marks:{}
});

save();
renderAll();

sheet.classList.remove("show");

titleInput.value="";
targetInput.value="";
freqInput.disabled=false;

};



/*
RENDER
*/

function renderAll(){

taskList.innerHTML="";

tasks.forEach(renderTask);

}



function renderTask(task){

const card=document.createElement("div");

card.className="card";

if(isTaskCompleted(task))
card.classList.add("completed");


card.innerHTML=`

<div class="card-top">

<div>

<div class="title">${task.title}</div>

<div class="best">
Current: ${task.cur} | Best: ${task.max}
</div>

</div>

<div class="tick">

<button class="tick-btn">✔</button>

<button class="del-btn">🗑</button>

<div class="intensity-menu">

<button data-l="light">Light</button>
<button data-l="moderate">Moderate</button>
<button data-l="intense">Intense</button>

</div>

</div>

</div>

<div class="days"></div>

<div class="grid"></div>
`;

taskList.appendChild(card);

const grid=card.querySelector(".grid");
const days=card.querySelector(".days");

if(task.freq==="daily") renderDaily(task,grid,days);
if(task.freq==="weekly") renderWeekly(task,grid);
if(task.freq==="monthly") renderMonthly(task,grid);



/*
DELETE
*/

card.querySelector(".del-btn").onclick=()=>{

if(confirm("Delete task?")){

tasks=tasks.filter(t=>t.id!==task.id);

save();

renderAll();

}

};



/*
TICK
*/

const menu=card.querySelector(".intensity-menu");

card.querySelector(".tick-btn").onclick=e=>{
e.stopPropagation();

document.querySelectorAll(".intensity-menu").forEach(m=>{
if(m!==menu) m.style.display="none";
});

menu.style.display=menu.style.display==="flex"?"none":"flex";
};



menu.querySelectorAll("button").forEach(btn=>{

btn.onclick=()=>{

if(isTaskCompleted(task)) return;

const key=getMarkKey(task,today);

if(task.freq!=="daily" && task.marks[key]){
alert("Already marked for this period");
return;
}

const prev=getPrevKey(task,today);

if(!task.marks[key]){

if(task.marks[prev]) task.cur++;
else task.cur=1;

task.max=Math.max(task.max,task.cur);

}

task.marks[key]=btn.dataset.l;

save();
renderAll();

};

});

}



/*
DAILY
*/

function renderDaily(task,grid,daysRow){

daysRow.innerHTML="<div>M</div><div>T</div><div>W</div><div>Th</div><div>F</div><div>S</div><div>Su</div>";

grid.innerHTML="";

const y=today.getFullYear();
const m=today.getMonth();

const first=new Date(y,m,1);
const monthStartOffset=(first.getDay()+6)%7;

const daysInMonth=new Date(y,m+1,0).getDate();

/*
TARGET MODE
*/

if(task.target){

const startDate=new Date(task.start);

/* weekday of start date aligned to monday */
const startOffset=(startDate.getDay()+6)%7;

/* pad cells before start date */
for(let i=0;i<startOffset;i++){
grid.appendChild(document.createElement("div"));
}

for(let i=0;i<task.target;i++){

const d=new Date(startDate);
d.setDate(startDate.getDate()+i);

/* stop if month changes */
if(d.getMonth()!==m) break;

const key=dayKey(d);

const box=document.createElement("div");
box.className="box";
box.textContent=d.getDate();

if(task.marks[key])
box.classList.add(task.marks[key]);

if(key===dayKey(today))
box.classList.add("today");

grid.appendChild(box);

}

return;

}


/*
NORMAL MONTH VIEW
*/

for(let i=0;i<monthStartOffset;i++)
grid.appendChild(document.createElement("div"));

for(let d=1;d<=daysInMonth;d++){

const date=new Date(y,m,d);
const key=dayKey(date);

const box=document.createElement("div");
box.className="box";
box.textContent=d;

if(task.marks[key])
box.classList.add(task.marks[key]);

if(key===dayKey(today))
box.classList.add("today");

grid.appendChild(box);

}

}



/*
WEEKLY
*/

function renderWeekly(task,grid){

grid.innerHTML="";

const y=today.getFullYear();
const m=today.getMonth();

const first=new Date(y,m,1);
const last=new Date(y,m+1,0);

let weekIndex=1;

let cursor=new Date(first);

cursor.setDate(cursor.getDate()-cursor.getDay());

while(cursor<=last){

const key=getWeekKey(cursor);

const box=document.createElement("div");

box.className="box";

box.textContent=`W${weekIndex}`;

if(task.marks[key])
box.classList.add(task.marks[key]);

if(key===getWeekKey(today))
box.classList.add("today");

grid.appendChild(box);

cursor.setDate(cursor.getDate()+7);

weekIndex++;

}

}



/*
MONTHLY
*/

function renderMonthly(task,grid){

grid.innerHTML="";

const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const y=today.getFullYear();

for(let i=0;i<12;i++){

const d=new Date(y,i,1);

const key=monthKey(d);

const box=document.createElement("div");

box.className="box";

box.textContent=months[i];

if(task.marks[key])
box.classList.add(task.marks[key]);

if(key===monthKey(today))
box.classList.add("today");

grid.appendChild(box);

}

}



renderAll();
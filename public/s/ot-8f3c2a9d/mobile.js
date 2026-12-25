document.querySelectorAll(".tbl, .t5").forEach(table => {
  const labels = [...table.querySelectorAll(".th > div, .head > .th")].map(cell => cell.textContent.trim());
  table.querySelectorAll(".tr:not(.th), .row").forEach(row => {
    [...row.children].forEach((cell, index) => {
      if (index > 0 && labels[index]) cell.setAttribute("data-label", labels[index]);
    });
  });
});

const sceneSection=document.createElement("section");
sceneSection.className="proposal-simulator";
sceneSection.innerHTML='<div class="proposal-simulator__intro"><h2>Перефасовка от первого лица</h2><p>Пройдите рабочий цикл в ангаре: от мешка до заполненного биг-бега.</p><button type="button" id="start-simulator">Открыть симулятор ↗</button></div><div id="simulator-mount"></div>';
document.querySelectorAll(".stage")[2]?.after(sceneSection);
const start=document.getElementById("start-simulator");
const mount=document.getElementById("simulator-mount");
start.addEventListener("click",()=>{
  if(mount.firstChild){mount.replaceChildren();start.textContent="Открыть симулятор ↗";return;}
  const frame=document.createElement("iframe");
  frame.src="simulator/index.html?embed";
  frame.title="Симулятор перефасовки";
  frame.allow="fullscreen";
  frame.allowFullscreen=true;
  frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-pointer-lock");
  mount.append(frame);
  start.textContent="Закрыть симулятор";
});

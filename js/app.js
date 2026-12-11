// waterworld page-specific code
var canvas, ctx;
var agentView = false;
var humanControls = false;
const avgRatio = movingAverage(50);

const blackColor = "rgb(0,0,0)";
const wallColor = "rgb(187, 187, 187)";
const appleColor = "rgb(150,255,150)";
const poisonColor = "rgb(255, 150, 150)";

function enableButton(id, enabled) {
  if(enabled) {
    document.getElementById(id).removeAttribute("disabled");
  } else {
    document.getElementById(id).setAttribute("disabled", true);
  }
}

function draw() {
  agentView = window.ww.skipdraw ;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 1;
  var agents = w.agents;
  
  // draw walls in environment
  ctx.strokeStyle = wallColor;
  ctx.beginPath();
  for(var i=0,n=w.walls.length;i<n;i++) {
    var q = w.walls[i];
    ctx.moveTo(q.p1.x, q.p1.y);
    ctx.lineTo(q.p2.x, q.p2.y);
  }
  ctx.stroke();

  // draw agents
  // color agent based on reward it is experiencing at the moment
  var r = 0;
  ctx.fillStyle = "rgb(" + r + ", 150, 150)";
  ctx.strokeStyle = blackColor;
  for(var i=0,n=agents.length;i<n;i++) {
    var a = agents[i];
    
    // draw agents body
    ctx.beginPath();
    ctx.arc(a.op.x, a.op.y, a.rad, 0, Math.PI*2, true);
    ctx.fill();
    ctx.stroke();
    
    // draw agents sight
    for(var ei=0,ne=a.eyes.length;ei<ne;ei++) {
      var e = a.eyes[ei];
      var sr = e.sensed_proximity;
      if(e.sensed_type === -1 || e.sensed_type === 0) {
        ctx.strokeStyle = "rgb(200,200,200)"; // wall or nothing
      }
      if(e.sensed_type === 1) { ctx.strokeStyle = appleColor; } // apples
      if(e.sensed_type === 2) { ctx.strokeStyle = poisonColor; } // poison
      ctx.beginPath();
      ctx.moveTo(a.op.x, a.op.y);
      ctx.lineTo(a.op.x + sr * Math.sin(a.oangle + e.angle),
                  a.op.y + sr * Math.cos(a.oangle + e.angle));
      ctx.stroke();
    }
  }
  
  // draw items
  ctx.strokeStyle = blackColor;
  if(!agentView) {
    for(var i=0,n=w.items.length;i<n;i++) {
      var it = w.items[i];
      if(it.type === 1) ctx.fillStyle = appleColor;
      if(it.type === 2) ctx.fillStyle = poisonColor;
      ctx.beginPath();
      ctx.arc(it.p.x, it.p.y, it.rad, 0, Math.PI*2, true);
      ctx.fill();
      ctx.stroke();
    }
  }
}

// Tick the world
var smooth_reward_history = []; // [][];
var smooth_reward = [];
var flott = 0;
function tick() {

  if(simspeed === 3) {
    for(var k=0;k<50;k++) {
      w.tick();
    }
  } else {
    w.tick();
  }
  draw();
  updateStats();
  
  /*
  flott += 1;
  for(i=0; i<w.agents.length; i++) {
    var rew = w.agents[i].last_reward;
    if(!smooth_reward[i]) { smooth_reward[i] = 0; }
    smooth_reward[i] = smooth_reward[i] * 0.999 + rew * 0.001;
    if(flott === 50) {
      // record smooth reward
      if(smooth_reward_history[i].length >= nflot) {
        smooth_reward_history[i] = smooth_reward_history[i].slice(1);
      }
      smooth_reward_history[i].push(smooth_reward[i]);
    }
  }
  if(flott === 50) {
    flott = 0;
  }
    */

  var agent = w.agents[0];
  if(typeof agent.expi !== 'undefined') {
    document.getElementById("expi").innerHTML = agent.expi;
  }
  if(typeof agent.tderror !== 'undefined') {
    document.getElementById("tde").innerHTML = agent.tderror.toFixed(3);
  }
}

var simspeed = 2;
function goveryfast() {
  window.ww.sound = false;
  window.clearInterval(current_interval_id);
  current_interval_id = setInterval(tick, 0);
  window.ww.skipdraw = true;
  simspeed = 3;
  enableButton("fastButton", false);
  enableButton("normalButton", true);
}
function gonormal() {
  window.ww.sound = true;
  window.clearInterval(current_interval_id);
  current_interval_id = setInterval(tick, 30);
  window.ww.skipdraw = false;
  simspeed = 1;
  enableButton("fastButton", true);
  enableButton("normalButton", false);
}

function saveAgent() {
  var brain = w.agents[0].brain;
  document.getElementById("mysterybox").style.display = "block";
  document.getElementById("mysterybox").value = JSON.stringify(brain.toJSON());
}

function resetAgent() {
  eval(document.getElementById("agentspec").value)
  var brain = new RL.DQNAgent(env, spec);
  w.agents[0].brain = brain;
}

function loadAgent() {
  fetch("trained-agents/wateragent.json")
    .then(response => response.json())
    .then(data => {
      var agent = w.agents[0].brain;
      agent.fromJSON(data); // corss your fingers...
      // set epsilon to be much lower for more optimal behavior
      agent.epsilon = 0.05;
      /*
      document.getElementById("slider").value = agent.epsilon;
      document.getElementById("eps").innerHTML = agent.epsilon.toFixed(2);
      */
      // kill learning rate to not learn
      agent.alpha = 0;
      enableButton("loadButton", false);
    });
}

function toggleAgentView() {
  agentView = !agentView;
}

var w; // global world object
var current_interval_id;
function start() {
  avgRatio.reset();
  canvas = document.getElementById("canvas");
  ctx = canvas.getContext("2d");
  
  eval(document.getElementById("agentspec").value)

  w = new World();
  w.agents = [];
  for(var k = 0; k < 1; k++) {
    var a = new Agent();
    env = a;
    a.brain = new RL.DQNAgent(env, spec); // give agent a TD brain
    //a.brain = new RL.RecurrentReinforceAgent(env, {});
    w.agents.push(a);
    smooth_reward_history.push([]);
  }

  /*
  const slider = document.getElementById("slider");
  slider.min = 0;
  slider.max = 1;
  slider.step = 0.01;
  slider.value = w.agents[0].brain.epsilon;
  slider.oninput = function() {
    w.agents[0].brain.epsilon = parseFloat(this.value);
    document.getElementById("eps").innerHTML = this.value.toFixed(2);
  };
  document.getElementById("eps").innerHTML = w.agents[0].brain.epsilon.toFixed(2);
  slider.value = w.agents[0].brain.epsilon;
  */
  
  gonormal();

  initDraggableControls();

  // render markdown

  document.querySelectorAll(".md").forEach(function(el){
    el.innerHTML = marked(el.innerHTML);
  });
  renderJax();
}

var jaxrendered = false;
function renderJax() {
  if(jaxrendered) { return; }
  (function () {
    var script = document.createElement("script");
    script.type = "text/javascript";
    script.src  = "http://cdn.mathjax.org/mathjax/latest/MathJax.js?config=TeX-AMS-MML_HTMLorMML";
    document.getElementsByTagName("head")[0].appendChild(script);
    jaxrendered = true;
  })();
}

function updateStats() {
  const agent = w.agents[0];
  const ratio = agent.poison == 0 ? 0 : agent.apples / agent.poison;
  avgRatio.add(ratio);
  document.getElementById('quality').innerHTML = avgRatio.get().toFixed(1);
}

function initDraggableControls() {
  const controls = document.getElementById('controls');
  const handle = document.getElementById('control-handle');
  let isDragging = false;
  let offsetX, offsetY;

  handle.addEventListener('mousedown', (e) => {
    isDragging = true;
    offsetX = e.clientX - controls.offsetLeft;
    offsetY = e.clientY - controls.offsetTop;
    handle.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    let x = e.clientX - offsetX;
    let y = e.clientY - offsetY;
    
    controls.style.left = x + 'px';
    controls.style.top = y + 'px';
    controls.style.bottom = 'auto';
    controls.style.right = 'auto';
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
    handle.style.cursor = 'grab';
  });
}

/*
function unusedUpdateStats() {
  var stats = "<ul>";
  for(var i=0; i<w.agents.length; i++) {
    const i=0;
    const ratio = w.agents[i].poison == 0 ? 0 : w.agents[i].apples / w.agents[i].poison;
    avgRatio.add(ratio);
    stats += "<li>Player " + (i+1) + ": " + w.agents[i].apples + " apples, " + w.agents[i].poison + " poison (ratio " + avgRatio.get().toFixed(1) + ")</li>";
  }
  stats += "</ul>";
  $("#apples_and_poison").html(stats);
}
*/
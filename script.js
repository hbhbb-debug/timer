const timeDisplay = document.getElementById('time-display');
const statusText = document.getElementById('status-text');
const card = document.getElementById('card');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const customInput = document.getElementById('custom-minutes');
const customBtn = document.getElementById('custom-btn');
const presetBtns = document.querySelectorAll('.preset-btn[data-minutes]');

const DEFAULT_MINUTES = 15;
const ORIGINAL_TITLE = document.title;

let totalSeconds = DEFAULT_MINUTES * 60;
let remainingSeconds = totalSeconds;
let endTimestamp = null;
let intervalId = null;
let state = 'idle'; // idle | running | paused | finished

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function render() {
  timeDisplay.textContent = formatTime(Math.max(remainingSeconds, 0));

  if (state === 'running') {
    document.title = `${formatTime(remainingSeconds)} - 집중 중`;
  } else if (state === 'paused') {
    document.title = `${formatTime(remainingSeconds)} - 일시정지`;
  } else if (state === 'finished') {
    document.title = `종료! - ${ORIGINAL_TITLE}`;
  } else {
    document.title = `${formatTime(remainingSeconds)} - ${ORIGINAL_TITLE}`;
  }

  startBtn.disabled = state === 'running';
  startBtn.textContent = state === 'paused' ? '재개' : '시작';
  pauseBtn.disabled = state !== 'running';
  card.classList.toggle('finished', state === 'finished');

  if (state === 'idle') {
    statusText.textContent = '시작 버튼을 눌러 집중을 시작하세요';
  } else if (state === 'running') {
    statusText.textContent = '집중 중입니다...';
  } else if (state === 'paused') {
    statusText.textContent = '일시정지됨';
  } else if (state === 'finished') {
    statusText.textContent = '집중 시간 종료!';
  }
}

function setDuration(minutes) {
  clearInterval(intervalId);
  intervalId = null;
  totalSeconds = minutes * 60;
  remainingSeconds = totalSeconds;
  state = 'idle';
  presetBtns.forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.minutes) === minutes);
  });
  render();
}

function tick() {
  remainingSeconds = Math.round((endTimestamp - Date.now()) / 1000);
  if (remainingSeconds <= 0) {
    remainingSeconds = 0;
    finish();
    return;
  }
  render();
}

function start() {
  if (state === 'running') return;
  endTimestamp = Date.now() + remainingSeconds * 1000;
  state = 'running';
  intervalId = setInterval(tick, 250);
  render();
}

function pause() {
  if (state !== 'running') return;
  clearInterval(intervalId);
  intervalId = null;
  remainingSeconds = Math.max(Math.round((endTimestamp - Date.now()) / 1000), 0);
  state = 'paused';
  render();
}

function reset() {
  clearInterval(intervalId);
  intervalId = null;
  remainingSeconds = totalSeconds;
  state = 'idle';
  render();
}

function finish() {
  clearInterval(intervalId);
  intervalId = null;
  remainingSeconds = 0;
  state = 'finished';
  render();
  playBeep();
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    [0, 0.35, 0.7].forEach(offset => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.3, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.32);
    });
  } catch (e) {
    // 오디오 재생 불가 환경은 무시
  }
}

presetBtns.forEach(btn => {
  btn.addEventListener('click', () => setDuration(Number(btn.dataset.minutes)));
});

customBtn.addEventListener('click', () => {
  const value = Number(customInput.value);
  if (value > 0 && value <= 180) {
    presetBtns.forEach(btn => btn.classList.remove('active'));
    setDuration(value);
  }
});

startBtn.addEventListener('click', start);
pauseBtn.addEventListener('click', pause);
resetBtn.addEventListener('click', reset);

presetBtns[0].classList.add('active');
render();

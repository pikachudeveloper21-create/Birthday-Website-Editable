"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type Screen =
  | "passcode"
  | "failure"
  | "choice"
  | "no"
  | "balloons"
  | "cake"
  | "video"
  | "hug"
  | "intro"
  | "memories"
  | "game"
  | "gift"
  | "miss"
  | "final";

const keypad = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const balloonColors = ["#ef476f", "#f78c6b", "#ffd166", "#55c79d", "#49a9e8", "#8a75dc", "#d665c2", "#ff9fba"];
const memoryImages = Array.from({ length: 6 }, (_, index) => `/assets/memory-${index + 1}.webp`);
const specialMessages = [
  "💌 You make every day feel like a celebration",
  "😂 Your laugh is my favorite sound",
  "💖 The way you love me unconditionally",
  "✨ You shine brighter than anyone",
  "👑 You are a queen in every way",
  "🎨 Your creative and artistic soul",
  "💪 Your strength and resilience inspire me",
  "🌹 Your beauty inside and out",
  "The magic you bring to my life",
];

function AmbientHearts() {
  return (
    <div className="ambient-hearts" aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => <span key={index}>♥</span>)}
    </div>
  );
}

function AnimatedScene({ asset, alt, compact = false }: { asset: string; alt: string; compact?: boolean }) {
  return (
    <div className={`animated-scene ${compact ? "compact" : ""}`}>
      <picture>
        <source srcSet={`/assets/${asset}.webp`} type="image/webp" />
        <img src={`/assets/${asset}.gif`} alt={alt} />
      </picture>
    </div>
  );
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("passcode");
  const [digits, setDigits] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [hintVisible, setHintVisible] = useState(false);
  const [passcodeError, setPasscodeError] = useState(false);
  const [popped, setPopped] = useState<Set<number>>(new Set());
  const [bursts, setBursts] = useState<Set<number>>(new Set());
  const [candlesOut, setCandlesOut] = useState<Set<number>>(new Set());
  const [videoEnded, setVideoEnded] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [hugReady, setHugReady] = useState(false);
  const [hugFailed, setHugFailed] = useState(false);
  const [introVideoFailed, setIntroVideoFailed] = useState(false);
  const [finalGifFailed, setFinalGifFailed] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState<Set<number>>(new Set());
  const [missingImages, setMissingImages] = useState<Set<number>>(new Set());
  const [gameOpen, setGameOpen] = useState<Set<number>>(new Set());
  const [giftOpen, setGiftOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [transitionLocked, setTransitionLocked] = useState(false);

  const mainRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const musicRef = useRef<HTMLAudioElement>(null);
  const animationAudioRef = useRef<HTMLAudioElement>(null);
  const timerRefs = useRef<number[]>([]);
  const lockRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  const schedule = (callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timerRefs.current = timerRefs.current.filter((item) => item !== timer);
      callback();
    }, delay);
    timerRefs.current.push(timer);
    return timer;
  };

  const unlockTransition = () => {
    lockRef.current = false;
    setTransitionLocked(false);
  };

  const go = (next: Screen) => {
    if (lockRef.current) return;
    if (next === "hug") setHugReady(false);
    lockRef.current = true;
    setTransitionLocked(true);
    setExiting(true);
    schedule(() => {
      setScreen(next);
      setExiting(false);
      unlockTransition();
    }, 220);
  };

  const finishTo = (next: Screen, delay: number) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setTransitionLocked(true);
    schedule(() => setExiting(true), Math.max(0, delay - 220));
    schedule(() => {
      setScreen(next);
      setExiting(false);
      unlockTransition();
    }, delay);
  };

  const vibrate = (pattern: number | number[] = 10) => {
    try { navigator.vibrate?.(pattern); } catch { /* Vibration is optional. */ }
  };

  const playTone = (frequency: number, duration = 0.07, type: OscillatorType = "sine") => {
    if (!soundOn) return;
    try {
      const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) return;
      const context = audioContextRef.current ?? new AudioContextConstructor();
      audioContextRef.current = context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = type;
      gain.gain.setValueAtTime(0.025, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    } catch { /* Sound must never block progress. */ }
  };

  const playBalloonPop = (index: number) => {
    if (!soundOn) return;
    try {
      const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) return;
      const context = audioContextRef.current ?? new AudioContextConstructor();
      audioContextRef.current = context;

      const duration = 0.11;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let sample = 0; sample < samples.length; sample += 1) {
        const decay = 1 - sample / samples.length;
        const noise = (((sample * 16807 + (index + 1) * 48271) % 2147483647) / 1073741823.5) - 1;
        samples[sample] = noise * decay * decay;
      }

      const burst = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const burstGain = context.createGain();
      burst.buffer = buffer;
      burst.playbackRate.value = 0.92 + index * 0.025;
      filter.type = "highpass";
      filter.frequency.value = 520 + index * 24;
      burstGain.gain.setValueAtTime(0.17, context.currentTime);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
      burst.connect(filter).connect(burstGain).connect(context.destination);

      const thump = context.createOscillator();
      const thumpGain = context.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(105 + index * 3, context.currentTime);
      thump.frequency.exponentialRampToValueAtTime(52, context.currentTime + 0.08);
      thumpGain.gain.setValueAtTime(0.1, context.currentTime);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.09);
      thump.connect(thumpGain).connect(context.destination);

      burst.start();
      thump.start();
      burst.stop(context.currentTime + duration);
      thump.stop(context.currentTime + 0.09);
    } catch { /* Sound must never block progress. */ }
  };

  const startMusic = () => {
    const music = musicRef.current;
    if (!soundOn || screen === "video" || !music || !music.paused) return;
    music.volume = 0.18;
    music.play().catch(() => undefined);
  };

  const toggleSound = () => {
    const next = !soundOn;
    const music = musicRef.current;
    const animationAudio = animationAudioRef.current;
    setSoundOn(next);
    vibrate(6);

    if (screen === "video") {
      music?.pause();
      if (!animationAudio) return;
      if (next && !videoEnded) {
        animationAudio.currentTime = videoRef.current?.currentTime ?? animationAudio.currentTime;
        animationAudio.volume = 0.9;
        animationAudio.play().catch(() => undefined);
      } else {
        animationAudio.pause();
      }
      return;
    }

    if (!music) return;
    if (next) {
      music.volume = 0.18;
      music.play().catch(() => undefined);
    } else {
      music.pause();
    }
  };

  const pressKey = (key: string) => {
    if (screen !== "passcode" || lockRef.current) return;
    vibrate(7);
    if (key === "*") setDigits("");
    else if (key === "#") setDigits((value) => value.slice(0, -1));
    else setDigits((value) => value.length < 4 ? value + key : value);
  };

  const submitPasscode = () => {
    if (digits.length !== 4 || lockRef.current) return;
    if (digits === "2006") {
      vibrate([12, 24, 12]);
      playTone(660, 0.12);
      setDigits("");
      go("choice");
      return;
    }

    lockRef.current = true;
    setTransitionLocked(true);
    setFailedAttempts((value) => value + 1);
    setPasscodeError(true);
    vibrate([30, 35, 30]);
    playTone(160, 0.14, "square");
    schedule(() => setDigits(""), 300);
    schedule(() => setExiting(true), 390);
    schedule(() => {
      setPasscodeError(false);
      setScreen("failure");
      setExiting(false);
      unlockTransition();
    }, 590);
  };

  const popBalloon = (index: number) => {
    if (lockRef.current || popped.has(index)) return;
    const next = new Set(popped);
    next.add(index);
    setPopped(next);
    setBursts((items) => new Set(items).add(index));
    schedule(() => setBursts((items) => {
      const cleaned = new Set(items);
      cleaned.delete(index);
      return cleaned;
    }), 650);
    vibrate(12);
    playBalloonPop(index);
    if (next.size === 8) finishTo("cake", 850);
  };

  const extinguishCandle = (index: number) => {
    if (lockRef.current || candlesOut.has(index)) return;
    const next = new Set(candlesOut);
    next.add(index);
    setCandlesOut(next);
    vibrate(8);
    playTone(120 - index * 5, 0.11, "sine");
    if (next.size === 5) {
      musicRef.current?.pause();
      const animationAudio = animationAudioRef.current;
      if (soundOn && animationAudio) {
        animationAudio.currentTime = 0;
        animationAudio.volume = 0.9;
        animationAudio.play().catch(() => undefined);
      }
      finishTo("video", 220);
    }
  };

  const continueAfterVideo = () => {
    animationAudioRef.current?.pause();
    if (soundOn) {
      const music = musicRef.current;
      if (music) {
        music.volume = 0.18;
        music.play().catch(() => undefined);
      }
    }
    go("hug");
  };

  const openMemory = (index: number) => {
    setMemoryOpen((current) => current.has(index) ? current : new Set(current).add(index));
    vibrate(7);
    playTone(500 + index * 22, 0.05);
  };

  const openGameCard = (index: number) => {
    setGameOpen((current) => current.has(index) ? current : new Set(current).add(index));
    vibrate(7);
    playTone(560 + index * 18, 0.05);
  };

  const openGift = () => {
    if (giftOpen || lockRef.current) return;
    setGiftOpen(true);
    vibrate([14, 20, 14]);
    playTone(760, 0.18, "triangle");
    finishTo("miss", 1450);
  };

  const resetJourney = () => {
    timerRefs.current.forEach(window.clearTimeout);
    timerRefs.current = [];
    videoRef.current?.pause();
    if (videoRef.current) videoRef.current.currentTime = 0;
    animationAudioRef.current?.pause();
    if (animationAudioRef.current) animationAudioRef.current.currentTime = 0;
    setDigits("");
    setFailedAttempts(0);
    setHintVisible(false);
    setPasscodeError(false);
    setPopped(new Set());
    setBursts(new Set());
    setCandlesOut(new Set());
    setVideoEnded(false);
    setVideoFailed(false);
    setHugReady(false);
    setHugFailed(false);
    setIntroVideoFailed(false);
    setFinalGifFailed(false);
    setMemoryOpen(new Set());
    setMissingImages(new Set());
    setGameOpen(new Set());
    setGiftOpen(false);
    setExiting(false);
    lockRef.current = false;
    setTransitionLocked(false);
    setScreen("passcode");
  };

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [screen]);

  useEffect(() => {
    if (screen !== "passcode") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (lockRef.current) return;
      if (/^[0-9]$/.test(event.key)) setDigits((value) => value.length < 4 ? value + event.key : value);
      else if (event.key === "Backspace" || event.key === "#") setDigits((value) => value.slice(0, -1));
      else if (event.key === "Escape" || event.key === "*") setDigits("");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen]);

  useEffect(() => {
    if (screen !== "video") return;
    const video = videoRef.current;
    if (!video) return;
    musicRef.current?.pause();
    video.muted = true;
    const animationAudio = animationAudioRef.current;
    if (animationAudio && !animationAudio.paused) video.currentTime = animationAudio.currentTime;
    const attempt = video.play();
    attempt?.catch(() => setVideoFailed(true));
    return () => {
      video.pause();
      animationAudio?.pause();
    };
  }, [screen]);

  useEffect(() => {
    const music = musicRef.current;
    if (!music) return;
    music.volume = 0.18;
    if (!soundOn) music.pause();
  }, [soundOn]);

  useEffect(() => {
    if (screen !== "hug") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setHugReady(true), reduced ? 300 : 6600);
    return () => window.clearTimeout(timer);
  }, [screen]);

  useEffect(() => () => {
    timerRefs.current.forEach(window.clearTimeout);
    audioContextRef.current?.close().catch(() => undefined);
  }, []);

  const renderScreen = () => {
    switch (screen) {
      case "passcode":
        return (
          <section className="screen passcode-screen" aria-labelledby="passcode-title">
            <div className="passcode-wrap">
              <p className="for-archu">For Archu ♡</p>
              <div className="love-card passcode-card">
                <AnimatedScene asset="passcode" alt="A shy illustrated character welcoming Archu" compact />
                <h1 id="passcode-title">Enter a passcode</h1>
                <div className={`passcode-dots ${passcodeError ? "is-error" : ""}`} aria-label={`${digits.length} of 4 digits entered`} aria-live="polite">
                  {[0, 1, 2, 3].map((index) => <span key={index}>{digits[index] ? "●" : ""}</span>)}
                </div>
                <div className="keypad">
                  {keypad.map((key) => (
                    <button
                      type="button"
                      className="key"
                      key={key}
                      onClick={() => pressKey(key)}
                      disabled={transitionLocked}
                      aria-label={key === "*" ? "Clear all digits" : key === "#" ? "Delete last digit" : `Digit ${key}`}
                    >{key}</button>
                  ))}
                </div>
                <button type="button" className="primary-button" onClick={submitPasscode} disabled={digits.length !== 4 || transitionLocked}>UNLOCK</button>
              </div>
            </div>
          </section>
        );

      case "failure":
        return (
          <section className="screen" aria-labelledby="failure-title">
            <div className="love-card reaction-card">
              <h1 id="failure-title" className="block-title">WRONG PASSCODE!</h1>
              <AnimatedScene asset="wrong-passcode" alt="A confused illustrated character surrounded by question marks" />
              <button type="button" className="primary-button wide-button" onClick={() => go("passcode")}>TRY AGAIN</button>
              {failedAttempts >= 1 && (
                <div className="hint-area">
                  <button type="button" className="text-button" onClick={() => setHintVisible(true)} aria-expanded={hintVisible}>HINT</button>
                  {hintVisible && <p className="hint-text">Passcode is your Birth Year</p>}
                </div>
              )}
            </div>
          </section>
        );

      case "choice":
        return (
          <section className="screen" aria-labelledby="choice-title">
            <div className="love-card reaction-card">
              <h1 id="choice-title" className="choice-copy">Archu, I made something special for u,<br />do u want to see?</h1>
              <AnimatedScene asset="choice" alt="An illustrated character waiting beside a computer" />
              <div className="choice-buttons">
                <button type="button" className="choice-button yes" onClick={() => go("balloons")}>YES</button>
                <button type="button" className="choice-button no" onClick={() => go("no")}>NO</button>
              </div>
            </div>
          </section>
        );

      case "no":
        return (
          <section className="screen" aria-labelledby="no-title">
            <div className="love-card reaction-card">
              <h1 id="no-title" className="choice-copy">Why did u click no?! 🥺</h1>
              <AnimatedScene asset="clicked-no" alt="A little illustrated character crying" />
              <button type="button" className="primary-button wide-button" onClick={() => go("choice")}>TRY AGAIN</button>
            </div>
          </section>
        );

      case "balloons":
        return (
          <section className="screen balloon-screen" aria-labelledby="balloon-title">
            <header className="screen-header compact-header">
              <p className="eyebrow">A little celebration</p>
              <h1 id="balloon-title">Pop them all</h1>
              <p className="progress-pill" aria-live="polite">{8 - popped.size} {8 - popped.size === 1 ? "balloon" : "balloons"} left</p>
            </header>
            <div className="balloon-field">
              {balloonColors.map((color, index) => (
                <button
                  type="button"
                  key={color}
                  className={`balloon ${popped.has(index) ? "popped" : ""}`}
                  style={{ "--balloon": color, "--delay": `${-(index % 4) * 0.6}s` } as CSSProperties}
                  onClick={() => popBalloon(index)}
                  disabled={popped.has(index) || transitionLocked}
                  aria-label={popped.has(index) ? `Balloon ${index + 1} popped` : `Pop balloon ${index + 1}`}
                >
                  <span className="balloon-shape" aria-hidden="true" />
                  <span className="balloon-string" aria-hidden="true" />
                  {bursts.has(index) && <span className="confetti-burst" aria-hidden="true">{Array.from({ length: 7 }, (_, item) => <i key={item} />)}</span>}
                </button>
              ))}
            </div>
          </section>
        );

      case "cake":
        return (
          <section className="screen cake-screen" aria-labelledby="cake-title">
            <div className="cake-content">
              <p className="eyebrow">Make a wish</p>
              <h1 id="cake-title">Happy Birthday</h1>
              <p className="instruction">Touch them to blow</p>
              <div className="cake-scene" role="group" aria-label="Five birthday candles">
                <div className="cake-sparkles" aria-hidden="true"><i>✦</i><i>♡</i><i>✦</i></div>
                <div className="candles-row">
                  {Array.from({ length: 5 }, (_, index) => (
                    <button
                      type="button"
                      key={index}
                      className={`candle ${candlesOut.has(index) ? "out" : ""}`}
                      onClick={() => extinguishCandle(index)}
                      disabled={candlesOut.has(index) || transitionLocked}
                      aria-label={candlesOut.has(index) ? `Candle ${index + 1} extinguished` : `Blow out candle ${index + 1}`}
                    >
                      <span className="flame" aria-hidden="true" />
                      {candlesOut.has(index) && <span className="smoke" aria-hidden="true">〰</span>}
                      <span className="candle-stick" aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <div className="cake-tier top">
                  <span className="icing icing-pink" aria-hidden="true"><i /><i /><i /><i /><i /></span>
                  <span className="cake-rosettes" aria-hidden="true"><i /><i /><i /><i /><i /></span>
                  <span className="cake-plaque">Archu</span>
                </div>
                <div className="cake-tier bottom">
                  <span className="icing icing-cream" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
                  <span className="cake-sprinkles" aria-hidden="true">✦ &nbsp; ♡ &nbsp; ✦ &nbsp; ♡ &nbsp; ✦</span>
                  <span className="cake-ribbon" aria-hidden="true" />
                </div>
                <div className="cake-board" aria-hidden="true" />
                <div className="cake-stand" aria-hidden="true"><span /></div>
              </div>
              <p className="progress-pill" aria-live="polite">{5 - candlesOut.size} lit</p>
            </div>
          </section>
        );

      case "video":
        return (
          <section className="screen video-screen" aria-label="Birthday video">
            <div className="video-frame">
              {!videoFailed ? (
                <video
                  ref={videoRef}
                  className="birthday-video"
                  src="/assets/animation.mp4"
                  poster="/assets/animation-poster.webp"
                  autoPlay
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  controlsList="nodownload noplaybackrate nofullscreen"
                  onTimeUpdate={(event) => {
                    const video = event.currentTarget;
                    if (video.duration && video.currentTime >= video.duration - 0.12) setVideoEnded(true);
                  }}
                  onEnded={() => {
                    animationAudioRef.current?.pause();
                    setVideoEnded(true);
                  }}
                  onError={() => { setVideoFailed(true); schedule(() => setVideoEnded(true), 700); }}
                />
              ) : (
                <div className="media-fallback"><span>💗</span><p>The birthday video could not play.</p></div>
              )}
              {videoEnded && (
                <button type="button" className="continue-overlay" onClick={continueAfterVideo}>
                  <span>Click anywhere</span>
                </button>
              )}
            </div>
          </section>
        );

      case "hug":
        return (
          <section className="screen hug-screen" aria-labelledby="hug-title">
            <div className="hug-card">
              <h1 id="hug-title">Virtual hug for ya!</h1>
              <div className="hug-media">
                {!hugFailed ? (
                  <picture>
                    <source srcSet="/assets/hug.webp" type="image/webp" />
                    <img src="/assets/hug.gif" alt="Two illustrated characters sharing a warm hug" onError={() => setHugFailed(true)} />
                  </picture>
                ) : <div className="media-fallback"><span>💗</span></div>}
                <span className="hug-heart" aria-hidden="true">♥</span>
              </div>
              <p className="miss-you-big">I MISS YOU</p>
            </div>
            {hugReady && <button type="button" className="click-anywhere" onClick={() => go("intro")}>Click anywhere</button>}
          </section>
        );

      case "intro":
        return (
          <section className="screen scroll-screen intro-screen" aria-labelledby="intro-title">
            <div className="intro-stack">
              <div className="orbit-wrap">
                <div className="heart-orbit" aria-hidden="true"><span>♥</span></div>
                <article className="love-card intro-card">
                  <h1 id="intro-title" className="left-title">Hey Baby ❤️</h1>
                  <p>Today is your special day! Let me celebrate how incredible a woman you are. This is my gift to you - a little journey through our most cherished moments.</p>
                  <button type="button" className="primary-button left-button" onClick={() => go("memories")}>Open Memories</button>
                </article>
              </div>
              <div className="media-panel">
                {!introVideoFailed ? (
                  <video src="/assets/couple-loop.mp4" poster="/assets/couple-poster.webp" autoPlay muted loop playsInline preload="metadata" onError={() => setIntroVideoFailed(true)} />
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/couple-poster.webp" alt="An illustrated couple sharing a tender moment" />
                  </>
                )}
              </div>
            </div>
          </section>
        );

      case "memories":
        return (
          <section className="screen scroll-screen memories-screen" aria-labelledby="memories-title">
            <header className="screen-header">
              <p className="eyebrow">Six little snapshots</p>
              <h1 id="memories-title">Birthday Memories</h1>
              <p>These are the moments that make you the most beautiful person to me. Thank you for being in my life.</p>
            </header>
            <div className="memory-grid">
              {memoryImages.map((src, index) => (
                <button
                  type="button"
                  className={`flip-card memory-card ${memoryOpen.has(index) ? "open" : ""}`}
                  key={src}
                  onClick={() => openMemory(index)}
                  aria-label={memoryOpen.has(index) ? `Memory ${index + 1} revealed` : `Reveal memory ${index + 1}`}
                  aria-pressed={memoryOpen.has(index)}
                >
                  <span className="flip-inner">
                    <span className="flip-back"><i>♥</i><small>memory {index + 1}</small></span>
                    <span className="flip-front">
                      {!missingImages.has(index) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={`A cherished portrait memory ${index + 1}`} loading="lazy" onError={() => setMissingImages((current) => new Set(current).add(index))} />
                      ) : <span className="photo-fallback">♡<small>Memory held close</small></span>}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className="primary-button wide-button section-button" onClick={() => go("game")}>Play a Game</button>
          </section>
        );

      case "game":
        return (
          <section className="screen scroll-screen game-screen" aria-labelledby="game-title">
            <header className="screen-header game-header">
              <h1 id="game-title">Why You’re Special 🎂</h1>
              <p>Click on the cards to reveal why you&apos;re the best woman!</p>
              <p className="progress-pill" aria-live="polite">{gameOpen.size} of 9 opened</p>
            </header>
            <div className="game-grid">
              {specialMessages.map((message, index) => (
                <button
                  type="button"
                  className={`flip-card game-card ${gameOpen.has(index) ? "open" : ""}`}
                  key={message}
                  onClick={() => openGameCard(index)}
                  aria-label={gameOpen.has(index) ? `Card ${index + 1}: ${message}` : `Reveal special message ${index + 1}`}
                  aria-pressed={gameOpen.has(index)}
                >
                  <span className="flip-inner">
                    <span className="flip-back"><i>?</i></span>
                    <span className="flip-front"><span>{message}</span><i className="revealed-heart" aria-hidden="true">♥</i></span>
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className="primary-button wide-button section-button" onClick={() => go("gift")} disabled={gameOpen.size !== 9}>Next</button>
          </section>
        );

      case "gift":
        return (
          <section className={`screen gift-screen ${giftOpen ? "opened" : ""}`} aria-labelledby="gift-title">
            <div className="gift-orbit" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <span key={index}>♥</span>)}</div>
            <button type="button" className="gift-button" onClick={openGift} disabled={giftOpen || transitionLocked} aria-label="Tap to open the birthday gift">
              <span className="gift-lid" aria-hidden="true"><i /></span>
              <span className="gift-box" aria-hidden="true"><i /></span>
              <span className="gift-sparkles" aria-hidden="true">✦ ♥ ✦</span>
            </button>
            <h1 id="gift-title">Tap to Open!</h1>
          </section>
        );

      case "miss":
        return (
          <section className="screen miss-screen" aria-labelledby="miss-title">
            <div className="miss-content">
              <div className="sparkle-heart" aria-hidden="true"><span>💖</span><i>✦</i><i>✦</i><i>✧</i></div>
              <h1 id="miss-title">I Miss You!</h1>
              <p>Your birthday is just the beginning! We have so many Happy Memories to Create. Happy birthday! 🌹</p>
              <button type="button" className="primary-button wide-button" onClick={() => go("final")}>The End?</button>
            </div>
          </section>
        );

      case "final":
        return (
          <section className="screen scroll-screen final-screen" aria-labelledby="final-title">
            <div className="final-content">
              <div className="final-media">
                {!finalGifFailed ? (
                  <picture>
                    <source srcSet="/assets/last.webp" type="image/webp" />
                    <img src="/assets/last.gif" alt="An illustrated couple sharing a playful birthday moment" onError={() => setFinalGifFailed(true)} />
                  </picture>
                ) : (
                  <div className="final-media-fallback" aria-label="A heart for Archu">♥</div>
                )}
                <span aria-hidden="true">♥</span>
              </div>
              <article className="love-card final-letter">
                <h1 id="final-title">Happy Birthday, Archu</h1>
                <p>Today is your day to shine and be celebrated. You deserve all the love and happiness of the world. Thank you for being the most amazing girl I have met. I am grateful to have you on my side. You always make me laugh and make my every single day some meaningful. I may have hurt you jani jani and najani najani, but you never mentioned it and stayed by my side. This was a small Gift, for the apology what you have been through due to me and Thank you gift, for what you have given to me.</p>
                <p className="closing">Happy Birthday to my one and only Cutipie, Pretty, Generous, Heartwarming, Gorgeous, Hot, Naughty and most Precious Girl. 🐰</p>
                <button type="button" className="primary-button wide-button" onClick={resetJourney}>Back to Start ❤️</button>
              </article>
            </div>
          </section>
        );
    }
  };

  return (
    <main ref={mainRef} className={`app-shell ${exiting ? "is-exiting" : ""}`} tabIndex={-1} aria-label="Birthday gift for Archu" onClickCapture={startMusic}>
      <AmbientHearts />
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- instrumental background music has no spoken content */}
      <audio ref={musicRef} src="/assets/music.mp3" loop preload="metadata" aria-hidden="true" />
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- mirrors the supplied animation soundtrack */}
      <audio ref={animationAudioRef} src="/assets/animation.mp4" preload="auto" aria-hidden="true" />
      <button
        type="button"
        className="sound-toggle"
        onClick={toggleSound}
        aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
        aria-pressed={soundOn}
      >{soundOn ? "🔊" : "🔇"}</button>
      {renderScreen()}
    </main>
  );
}

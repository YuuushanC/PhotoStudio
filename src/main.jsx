import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Aperture,
  BadgeCheck,
  Camera,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Crop,
  Download,
  Grid3X3,
  ImagePlus,
  Layers,
  Lightbulb,
  Lock,
  LogIn,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Upload,
  WandSparkles,
} from "lucide-react";
import "./styles.css";

const cropPresets = [
  { label: "Uber Eats 封面", size: "1440 x 1053", ratio: "1.37:1" },
  { label: "Uber Eats 商品", size: "1000 x 731", ratio: "1.37:1" },
  { label: "Foodpanda 封面", size: "2880 x 2304", ratio: "5:4" },
  { label: "Foodpanda 商品", size: "550 x 440", ratio: "5:4" },
  { label: "商業攝影原圖", size: "3000 x 2250", ratio: "4:3" },
];

const angles = [
  "90° Flat Lay",
  "75° 高視角",
  "45° 食客視角",
  "30° 低視角",
  "0° 平視角",
  "微距特寫",
  "荷蘭角",
  "Hand-in-frame",
  "對角線拍攝",
  "滿版裁切",
  "遠景帶環境",
  "剖面視角",
  "懸浮視角",
];

const backgrounds = [
  "Moody Dark 深色石板",
  "Clean Marble 大理石",
  "Rustic Wood 質樸木紋",
  "Pure Gray 去背純色",
  "Minimal Concrete 微水泥",
  "Japanese Linen 和風亞麻",
  "Stainless Kitchen 不鏽鋼廚房",
  "Fine Dining 黑白餐桌",
];

const templates = [
  "外送平台高轉換",
  "咖啡廳早午餐",
  "日式定食清爽",
  "高級餐酒館",
  "甜點精品櫥窗",
];

const paletteChoices = ["炭黑", "霧灰", "珍珠白", "銀灰", "暖灰", "冷灰"];

const workflowSteps = [
  {
    id: "upload",
    label: "上傳素材",
    helper: "選擇食品圖或批次菜單照片",
  },
  {
    id: "style",
    label: "AI 布景",
    helper: "套用模板、背景與品牌風格",
  },
  {
    id: "compose",
    label: "構圖視角",
    helper: "設定拍攝角度與主體位置",
  },
  {
    id: "adjust",
    label: "修圖調整",
    helper: "調整光影、景深與食物質感",
  },
  {
    id: "export",
    label: "裁切下載",
    helper: "輸出外送平台與商業尺寸",
  },
];

function useSocket() {
  const [status, setStatus] = useState("連線中");
  const [events, setEvents] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8787");
    socketRef.current = socket;

    socket.addEventListener("open", () => setStatus("即時連線"));
    socket.addEventListener("close", () => setStatus("離線預覽"));
    socket.addEventListener("error", () => setStatus("離線預覽"));
    socket.addEventListener("message", (message) => {
      const event = JSON.parse(message.data);
      setEvents((current) => [event, ...current].slice(0, 5));
    });

    return () => socket.close();
  }, []);

  const startJob = (mode) => {
    const jobId = crypto.randomUUID();
    const payload = { type: "job.start", mode, jobId };

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(payload));
    } else {
      const fallback = [
        "已建立離線預覽任務",
        "已偵測食物主體",
        "已生成商業攝影光影",
        "已套用裁切與下載設定",
      ];
      fallback.forEach((message, index) => {
        setTimeout(() => {
          setEvents((current) => [
            { type: "preview", jobId, progress: (index + 1) * 25, message },
            ...current,
          ]);
        }, 320 * (index + 1));
      });
    }
  };

  return { status, events, startJob };
}

function Button({ children, variant = "primary", className = "", ...props }) {
  return (
    <button className={`btn ${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}

function Stepper({ steps, activeStep, onStepChange }) {
  return (
    <section className="workflow-stepper" aria-label="功能步驟">
      {steps.map((step, index) => (
        <button
          className={index === activeStep ? "active" : ""}
          key={step.id}
          onClick={() => onStepChange(index)}
          type="button"
        >
          <span>{String(index + 1).padStart(2, "0")}</span>
          <strong>{step.label}</strong>
          <small>{step.helper}</small>
        </button>
      ))}
    </section>
  );
}

function StepFrame({ step, activeStep, totalSteps, onPrevious, onNext, children }) {
  return (
    <section className="step-frame" aria-label={`${step.label}操作區`}>
      <div className="step-frame-header">
        <div>
          <p className="eyebrow">Step {activeStep + 1} / {totalSteps}</p>
          <h2>{step.label}</h2>
          <p>{step.helper}</p>
        </div>
        <div className="step-actions">
          <Button variant="secondary" onClick={onPrevious} disabled={activeStep === 0}>上一步</Button>
          <Button onClick={onNext} disabled={activeStep === totalSteps - 1}>下一步</Button>
        </div>
      </div>
      <div className="step-content">
        {children}
      </div>
    </section>
  );
}

function Slider({ label, value, setValue, min = 0, max = 100, suffix = "%" }) {
  return (
    <label className="control">
      <span>
        {label}
        <strong>{value}{suffix}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
      />
    </label>
  );
}

function createDefaultRawSettings() {
  return {
    aperture: 42,
    temperature: 58,
    lighting: 68,
    steam: 34,
    gloss: 62,
    creative: 25,
    exposure: 52,
    contrast: 56,
    clarity: 46,
  };
}

function buildImageAdjustments(settings) {
  const blur = Math.max(0, (100 - settings.aperture) / 32);
  const brightness = 0.78 + settings.exposure / 130;
  const contrast = 0.75 + settings.contrast / 95;
  const saturate = 0.92 + settings.temperature / 165 + settings.gloss / 280;
  const warmth = settings.temperature - 50;
  const shadow = 0.14 + settings.lighting / 340;

  return {
    "--photo-blur": `${blur.toFixed(2)}px`,
    "--photo-brightness": brightness.toFixed(2),
    "--photo-contrast": contrast.toFixed(2),
    "--photo-saturate": saturate.toFixed(2),
    "--photo-sepia": Math.max(0, warmth / 180).toFixed(2),
    "--photo-hue": `${(-warmth / 5).toFixed(1)}deg`,
    "--photo-shadow": shadow.toFixed(2),
    "--photo-gloss": (settings.gloss / 100).toFixed(2),
    "--photo-steam": (settings.steam / 100).toFixed(2),
    "--photo-clarity": (settings.clarity / 100).toFixed(2),
  };
}

function Knob({ label, value, setValue, suffix = "" }) {
  const angle = -130 + (value / 100) * 260;
  return (
    <label className="knob-wrap">
      <span className="knob-label">{label}</span>
      <input
        aria-label={label}
        className="knob-input"
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
      />
      <span className="knob" style={{ "--angle": `${angle}deg` }}>
        <span />
      </span>
      <strong>{value}{suffix}</strong>
    </label>
  );
}

function UploadPanel({ mode, onStart, onFilesSelected }) {
  const [fileName, setFileName] = useState("");

  return (
    <section className="panel upload-panel" aria-label="圖片上傳">
      <div>
        <p className="eyebrow">{mode === "single" ? "單張優化" : "商業菜單批次處理"}</p>
        <h2>{mode === "single" ? "上傳美食照片，生成商業攝影成品" : "鎖定品牌風格，批次生成一致菜單照"}</h2>
        <p className="muted">
          支援主體偵測、背景生成、上傳背景合成、整體光影優化與平台裁切。
        </p>
      </div>

      <label className="dropzone">
        <input
          type="file"
          accept="image/*"
          multiple={mode === "batch"}
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            setFileName(files.map((file) => file.name).join(", "));
            onFilesSelected(files);
          }}
        />
        <ImagePlus aria-hidden="true" />
        <span>{mode === "batch" ? "拖曳或選擇多張食品圖" : "拖曳或選擇一張食品圖"}</span>
        <small>{fileName || "JPG, PNG, HEIC"}</small>
      </label>

      <div className="button-row">
        <Button onClick={() => onStart(mode)}>
          <WandSparkles aria-hidden="true" />
          開始 AI 優化
        </Button>
        <Button variant="secondary">
          <Upload aria-hidden="true" />
          上傳背景圖
        </Button>
      </div>
    </section>
  );
}

function PreviewStage({ mode, events, images, selectedImageIndex, onSelectImage, rawSettings }) {
  const latestProgress = events.find((event) => typeof event.progress === "number")?.progress || 0;
  const selectedImage = images[selectedImageIndex];
  const imageStyle = buildImageAdjustments(rawSettings);
  const visibleEvents = events.length ? events : [{ message: "等待上傳圖片與 AI 任務", progress: 0 }];

  return (
    <section className="stage" aria-label="圖片預覽與主體定位">
      <div className="stage-toolbar">
        <span className="status-dot">AI {latestProgress}%</span>
        <div>
          <Button variant="icon" aria-label="上一張"><ChevronLeft aria-hidden="true" /></Button>
          <Button variant="icon" aria-label="下一張"><ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>

      <div className={`canvas ${selectedImage ? "has-photo" : ""}`} style={imageStyle}>
        {selectedImage ? (
          <img className="uploaded-photo" src={selectedImage.url} alt={`${selectedImage.name} 修圖預覽`} />
        ) : (
          <div className="empty-preview">
            <ImagePlus aria-hidden="true" />
            <span>上傳圖片後可在此即時修圖</span>
          </div>
        )}
        <div className="grid" aria-hidden="true" />
        {!selectedImage && <div className="plate">
          <span />
        </div>}
        <div className="subject-box">
          <Grid3X3 aria-hidden="true" />
          可拖曳主圖範圍
        </div>
        {selectedImage && (
          <>
            <div className="light-sweep" aria-hidden="true" />
            <div className="steam-layer" aria-hidden="true" />
          </>
        )}
      </div>

      <details className="event-feed" aria-live="polite">
        <summary>
          <span>處理流程</span>
          <strong>{latestProgress}%</strong>
        </summary>
        <div className="event-feed-list">
          {visibleEvents.map((event, index) => (
            <div key={`${event.message}-${index}`}>
              <span>{event.progress ?? 0}%</span>
              <p>{event.message}</p>
            </div>
          ))}
        </div>
      </details>

      {mode === "batch" && (
        <div className="filmstrip" aria-label="批次照片瀏覽">
          {(images.length ? images : [1, 2, 3, 4]).map((item, index) => (
            <button
              className={index === selectedImageIndex ? "active" : ""}
              key={typeof item === "number" ? item : item.id}
              onClick={() => onSelectImage(index)}
            >
              {typeof item === "number" ? `菜品 ${item}` : item.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function CameraRawControls({ settings, onChange, hasImage }) {
  const update = (key) => (value) => onChange((current) => ({ ...current, [key]: value }));

  return (
    <section className="panel controls-panel" aria-label="專業攝影控制台">
      <div className="section-title">
        <SlidersHorizontal aria-hidden="true" />
        <div>
          <p className="eyebrow">Photoshop Camera Raw</p>
          <h2>專業攝影控制台</h2>
        </div>
      </div>

      {!hasImage && <p className="control-notice">請先上傳圖片。上傳後旋鈕與滑桿會即時套用到預覽。</p>}

      <div className="knob-grid">
        <Knob label="景深 f/1.2 - f/16" value={settings.aperture} setValue={update("aperture")} />
        <Knob label="食物色調 / 白平衡" value={settings.temperature} setValue={update("temperature")} />
        <Knob label="側逆光 / 頂光" value={settings.lighting} setValue={update("lighting")} />
      </div>

      <Slider label="曝光" value={settings.exposure} setValue={update("exposure")} />
      <Slider label="對比" value={settings.contrast} setValue={update("contrast")} />
      <Slider label="清晰度 / 紋理" value={settings.clarity} setValue={update("clarity")} />
      <Slider label="熱氣 / 蒸氣" value={settings.steam} setValue={update("steam")} />
      <Slider label="油亮感 / Glaze" value={settings.gloss} setValue={update("gloss")} />
      <Slider label="AI 創意程度" value={settings.creative} setValue={update("creative")} />

      <div className="toggle-grid">
        <label><input type="checkbox" defaultChecked /> 冷飲水珠</label>
        <label><input type="checkbox" defaultChecked /> 保留份量與配料</label>
        <label><input type="checkbox" /> 增加豐盛感</label>
      </div>
    </section>
  );
}

function StylePanel() {
  const [selectedColors, setSelectedColors] = useState(["霧灰", "珍珠白"]);

  return (
    <section className="panel" aria-label="布景與風格設定">
      <div className="section-title">
        <Palette aria-hidden="true" />
        <div>
          <p className="eyebrow">Set Design & Style</p>
          <h2>布景、道具與品牌預設</h2>
        </div>
      </div>

      <div className="field">
        <label htmlFor="prompt">背景提示詞</label>
        <textarea id="prompt" rows="3" placeholder="例如：木紋桌面、45° 食客視角、側逆光、散落香草與餐巾布" />
      </div>

      <div className="chips" aria-label="背景材質庫">
        {backgrounds.map((item) => <button key={item}>{item}</button>)}
      </div>

      <div className="template-grid">
        {templates.map((item) => (
          <button key={item}>
            <Sparkles aria-hidden="true" />
            {item}
          </button>
        ))}
      </div>

      <div className="palette-grid" aria-label="整體配色">
        {paletteChoices.map((color) => (
          <label key={color}>
            <input
              type="checkbox"
              checked={selectedColors.includes(color)}
              onChange={() => {
                setSelectedColors((current) =>
                  current.includes(color)
                    ? current.filter((item) => item !== color)
                    : [...current, color],
                );
              }}
            />
            <span />
            {color}
          </label>
        ))}
      </div>

      <div className="button-row">
        <Button>
          <Lock aria-hidden="true" />
          儲存 Brand Preset
        </Button>
        <Button variant="secondary">背景與擺設完全一致</Button>
      </div>
      <p className="hint">未登入者會暫存於 cookie。登入會員可永久保存風格設定，最多 100 組。</p>
    </section>
  );
}

function CompositionPanel() {
  return (
    <section className="panel" aria-label="構圖與視角設定">
      <div className="section-title">
        <Aperture aria-hidden="true" />
        <div>
          <p className="eyebrow">Composition & Angles</p>
          <h2>13 種專業攝影視角</h2>
        </div>
      </div>

      <div className="angle-grid">
        {angles.map((angle, index) => (
          <button className={index === 2 ? "active" : ""} key={angle}>{angle}</button>
        ))}
      </div>

      <div className="position-pad" aria-label="九宮格主體定位">
        {Array.from({ length: 9 }).map((_, index) => (
          <button className={index === 4 ? "active" : ""} key={index} aria-label={`定位點 ${index + 1}`} />
        ))}
      </div>
    </section>
  );
}

function ExportPanel() {
  return (
    <section className="panel export-panel" aria-label="裁切與下載">
      <div className="section-title">
        <Crop aria-hidden="true" />
        <div>
          <p className="eyebrow">Crop & Export</p>
          <h2>外送平台精準裁切</h2>
        </div>
      </div>

      <div className="preset-list">
        {cropPresets.map((preset) => (
          <button key={preset.label}>
            <span>{preset.label}</span>
            <strong>{preset.size}</strong>
            <small>{preset.ratio}</small>
          </button>
        ))}
      </div>

      <div className="download-grid">
        {["JPG", "PNG", "SVG"].map((format) => (
          <Button variant="secondary" key={format}>
            <Download aria-hidden="true" />
            {format}
          </Button>
        ))}
      </div>
      <p className="hint">瀏覽器會開啟下載流程，讓使用者選擇本機端存放位置。</p>
    </section>
  );
}

function LoginPanel({ socketStatus }) {
  return (
    <aside className="account-panel" aria-label="會員與系統狀態">
      <div>
        <p className="eyebrow">SaaS Account</p>
        <h2>會員與即時服務</h2>
      </div>
      <Button className="full-width">
        <LogIn aria-hidden="true" />
        使用 Google 登入
      </Button>
      <div className="system-card">
        <Cloud aria-hidden="true" />
        <div>
          <span>WebSocket</span>
          <strong>{socketStatus}</strong>
        </div>
      </div>
      <div className="system-card">
        <BadgeCheck aria-hidden="true" />
        <div>
          <span>Preset 容量</span>
          <strong>0 / 100</strong>
        </div>
      </div>
    </aside>
  );
}

function App() {
  const [mode, setMode] = useState("single");
  const [activeStep, setActiveStep] = useState(0);
  const [images, setImages] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [rawSettings, setRawSettings] = useState(createDefaultRawSettings);
  const { status, events, startJob } = useSocket();
  const modeCopy = useMemo(() => mode === "single" ? "單張優化" : "批次菜單", [mode]);

  useEffect(() => {
    return () => {
      images.forEach((image) => URL.revokeObjectURL(image.url));
    };
  }, [images]);

  const handleFilesSelected = (files) => {
    if (!files.length) return;

    setImages((current) => {
      current.forEach((image) => URL.revokeObjectURL(image.url));
      return files.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        url: URL.createObjectURL(file),
      }));
    });
    setSelectedImageIndex(0);
    setActiveStep(1);
  };

  const goToPreviousStep = () => setActiveStep((current) => Math.max(0, current - 1));
  const goToNextStep = () => setActiveStep((current) => Math.min(workflowSteps.length - 1, current + 1));
  const activeWorkflow = workflowSteps[activeStep];
  const stepPanels = {
    upload: (
      <UploadPanel mode={mode} onStart={startJob} onFilesSelected={handleFilesSelected} />
    ),
    style: (
      <StylePanel />
    ),
    compose: (
      <CompositionPanel />
    ),
    adjust: (
      <CameraRawControls
        settings={rawSettings}
        onChange={setRawSettings}
        hasImage={images.length > 0}
      />
    ),
    export: (
      <ExportPanel />
    ),
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#main" aria-label="Kaukuai AI Food Photo Studio">
          <Camera aria-hidden="true" />
          <span>Kaukuai AI Food Photo Studio</span>
        </a>
        <nav aria-label="主要功能">
          <button className={mode === "single" ? "active" : ""} onClick={() => setMode("single")}>單張優化</button>
          <button className={mode === "batch" ? "active" : ""} onClick={() => setMode("batch")}>批次菜單</button>
        </nav>
      </header>

      <main id="main" className="workspace figma-workspace">
        <section className="editor-toolbar">
          <div>
            <p className="eyebrow">AI 商業美食攝影 SaaS</p>
            <h1>{modeCopy}工作台</h1>
          </div>
          <div className="toolbar-actions">
            <Button><Lightbulb aria-hidden="true" /> 套用推薦模板</Button>
            <Button variant="secondary"><Layers aria-hidden="true" /> 管理品牌預設</Button>
          </div>
        </section>

        <div className="editor-shell">
          <aside className="left-rail" aria-label="流程與專案">
            <Stepper steps={workflowSteps} activeStep={activeStep} onStepChange={setActiveStep} />
            <LoginPanel socketStatus={status} />
          </aside>

          <div className="canvas-column">
            <div className="canvas-header">
              <div>
                <span>Canvas</span>
                <strong>{activeWorkflow.label}</strong>
              </div>
              <span className="status-dot">Step {activeStep + 1} / {workflowSteps.length}</span>
            </div>
            <PreviewStage
              mode={mode}
              events={events}
              images={images}
              selectedImageIndex={selectedImageIndex}
              onSelectImage={setSelectedImageIndex}
              rawSettings={rawSettings}
            />
          </div>

          <aside className="inspector-panel" aria-label="目前步驟設定">
            <StepFrame
              step={activeWorkflow}
              activeStep={activeStep}
              totalSteps={workflowSteps.length}
              onPrevious={goToPreviousStep}
              onNext={goToNextStep}
            >
              {stepPanels[activeWorkflow.id]}
            </StepFrame>
          </aside>
        </div>
      </main>

      <footer>
        Copyright © 2026 Kaukuai Studio. All rights reserved.
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

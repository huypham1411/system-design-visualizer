import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { MODULES_EN, LESSONS_EN, E2E_EN } from './contentEn';

const UI_STRINGS = {
  vi: {
    brandSubtitle: 'Interactive System Design',
    themeToggleTitle: 'Chuyển chế độ Sáng / Tối',
    langToggleTitle: 'Switch Language (Tiếng Việt / English)',
    tabLessons: 'Bài học Trực quan',
    tabE2E: 'Chu Kỳ Khép Kín (E2E)',
    tabLab: 'Design Lab (Kéo - Thả)',
    tabCalculator: 'Capacity Estimator',
    searchPlaceholderShort: 'Tìm nhanh khái niệm...',
    searchPlaceholderFull: 'Tìm bài học, chủ đề (DNS, Redis, WebGPU, SDF, Transformer, Flash Sale...)...',
    searchNoResults: 'Không tìm thấy bài học nào khớp với',
    footerSummary: '{lessons} Bài học · {steps} Bước',
    readApprox: 'Đọc ~',
    btnE2E: 'Chu Kỳ Khép Kín (E2E)',
    btnE2ETitle: 'Xem mô phỏng độc lập 1 chu kỳ khép kín xuyên suốt toàn hệ thống',
    btnCustomSandbox: 'Custom Sơ Đồ Này',
    btnCustomSandboxTitle: 'Mở Sandbox để tự chỉnh thiết bị, IP/Subnet hoặc tham số theo đúng loại sơ đồ này',
    btnChaos: 'Chaos Simulator',
    btnChaosTitle: 'Bật chế độ mô phỏng đánh sập server node',
    btnMermaid: 'Mermaid Code',
    btnMermaidCopied: 'Đã chép Mermaid',
    btnMermaidTitle: 'Copy sơ đồ dưới dạng mã Mermaid.js',
    whatChangedHeading: 'Thay đổi trong kiến trúc:',
    proTipHeading: 'Kinh nghiệm thực chiến (Pro-Tip):',
    stepPrev: 'Trước',
    stepNext: 'Tiếp theo',
    stepReplayTitle: 'Chạy lại animation (Phím R)',
    stepLabel: 'Bước',
    e2eTagline: 'Mô phỏng xuyên suốt 1 chu kỳ độc lập · Click vào bất kỳ khối 3D nào để mổ xẻ kiến trúc bên trong',
    e2eHopsUnit: 'chặng',
    e2ePause: 'Tạm dừng',
    e2eResume: 'Chạy tiếp',
    e2eReplay: 'Chạy lại chu kỳ',
    e2eBackTitle: 'Lùi 1 chặng',
    e2eNextTitle: 'Tiến 1 chặng',
    e2eRestartTitle: 'Chạy lại từ chặng 1',
    e2eSpeed: 'Tốc độ',
    e2eKeyFact: 'Điểm cốt lõi cần nhớ:',
    e2eHopInspector: 'Chi tiết chặng hiện tại',
    e2eInput: 'Đầu vào (Payload In)',
    e2eOutput: 'Đầu ra (Payload Out)',
    e2eAllHops: 'Toàn bộ lộ trình chu kỳ',
    labTitle: '🛠️ Interactive Design Lab',
    labSubtitle: 'Kéo thả các thành phần kiến trúc và kiểm tra áp lực tải (Stress Testing) thời gian thực từ 1k đến 200k QPS!',
    calcTitle: '🧮 Back-of-the-Envelope Capacity Estimator',
    calcSubtitle: 'Công cụ tính toán lưu lượng, dung lượng đĩa và RAM cache chuẩn cấu trúc phỏng vấn System Design tại Big Tech.'
  },
  en: {
    brandSubtitle: 'Interactive System Design',
    themeToggleTitle: 'Toggle Light / Dark Mode',
    langToggleTitle: 'Chuyển ngôn ngữ (English / Tiếng Việt)',
    tabLessons: 'Visual Lessons',
    tabE2E: 'Closed-Loop Cycles (E2E)',
    tabLab: 'Design Lab (Drag & Drop)',
    tabCalculator: 'Capacity Estimator',
    searchPlaceholderShort: 'Quick search concepts...',
    searchPlaceholderFull: 'Search lessons & topics (DNS, Redis, WebGPU, SDF, Transformer, Flash Sale...)...',
    searchNoResults: 'No lessons found matching',
    footerSummary: '{lessons} Lessons · {steps} Steps',
    readApprox: 'Read ~',
    btnE2E: 'Closed-Loop (E2E)',
    btnE2ETitle: 'Open standalone end-to-end closed-loop system simulation',
    btnCustomSandbox: 'Customize Diagram',
    btnCustomSandboxTitle: 'Open Sandbox to tweak nodes, IP/Subnets, or parameters for this architecture',
    btnChaos: 'Chaos Simulator',
    btnChaosTitle: 'Toggle chaos mode to simulate server/node failures',
    btnMermaid: 'Mermaid Code',
    btnMermaidCopied: 'Copied Mermaid',
    btnMermaidTitle: 'Copy current diagram as Mermaid.js code',
    whatChangedHeading: 'Architectural Diff:',
    proTipHeading: 'Production Pro-Tip:',
    stepPrev: 'Previous',
    stepNext: 'Next',
    stepReplayTitle: 'Replay animation (Key R)',
    stepLabel: 'Step',
    e2eTagline: 'End-to-end single-cycle simulation · Click any 3D node to inspect its internal architecture',
    e2eHopsUnit: 'hops',
    e2ePause: 'Pause',
    e2eResume: 'Resume',
    e2eReplay: 'Replay Cycle',
    e2eBackTitle: 'Previous hop',
    e2eNextTitle: 'Next hop',
    e2eRestartTitle: 'Restart from hop 1',
    e2eSpeed: 'Speed',
    e2eKeyFact: 'Key Architectural Insight:',
    e2eHopInspector: 'Current Hop Inspector',
    e2eInput: 'Payload In',
    e2eOutput: 'Payload Out',
    e2eAllHops: 'Full Cycle Hops',
    labTitle: '🛠️ Interactive Design Lab',
    labSubtitle: 'Drag & drop system components and stress-test live load from 1k to 200k QPS in real time!',
    calcTitle: '🧮 Back-of-the-Envelope Capacity Estimator',
    calcSubtitle: 'Estimate QPS, storage footprint, bandwidth, and cache RAM for Big Tech system design interviews.'
  }
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('sdv-lang');
      if (saved === 'en' || saved === 'vi') return saved;
    } catch {
      // ignore storage errors
    }
    return 'vi';
  });

  useEffect(() => {
    try {
      localStorage.setItem('sdv-lang', lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);

  const value = useMemo(() => {
    const dict = UI_STRINGS[lang] || UI_STRINGS.vi;

    const t = (key, vars = null) => {
      let str = dict[key] ?? UI_STRINGS.vi[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(`{${k}}`, String(v));
        }
      }
      return str;
    };

    const localizeModule = (mod) => {
      if (lang !== 'en' || !mod) return mod;
      const en = MODULES_EN[mod.id];
      return en ? { ...mod, ...en } : mod;
    };

    const localizeLesson = (lesson) => {
      if (lang !== 'en' || !lesson) return lesson;
      const en = LESSONS_EN[lesson.id];
      if (!en) return lesson;
      return {
        ...lesson,
        title: en.title || lesson.title,
        subtitle: en.subtitle || lesson.subtitle,
        steps: (lesson.steps || []).map((st, idx) => {
          const stEn = en.steps?.[idx];
          if (!stEn) return st;
          return {
            ...st,
            title: stEn.title || st.title,
            explanation: stEn.explanation || st.explanation,
            proTip: stEn.proTip || st.proTip,
            whatChanged: stEn.whatChanged
              ? st.whatChanged.map((w, wi) => ({ ...w, text: stEn.whatChanged[wi] || w.text }))
              : st.whatChanged
          };
        })
      };
    };

    const localizeE2EFlow = (flow) => {
      if (lang !== 'en' || !flow) return flow;
      const en = E2E_EN[flow.id];
      if (!en) return flow;
      return {
        ...flow,
        title: en.title || flow.title,
        subtitle: en.subtitle || flow.subtitle,
        keyFact: en.keyFact || flow.keyFact,
        hops: (flow.hops || []).map((h, idx) => {
          const hEn = en.hops?.[idx];
          return hEn ? { ...h, detail: hEn.detail || h.detail, label: hEn.label || h.label } : h;
        })
      };
    };

    return {
      lang,
      setLang,
      toggleLang: () => setLang((prev) => (prev === 'vi' ? 'en' : 'vi')),
      t,
      localizeModule,
      localizeLesson,
      localizeE2EFlow
    };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n must be used within LanguageProvider');
  return ctx;
}

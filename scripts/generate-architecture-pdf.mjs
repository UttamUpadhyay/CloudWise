import { jsPDF } from "jspdf";
import fs from "fs";
import path from "path";

const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
const pageW = doc.internal.pageSize.getWidth();
const pageH = doc.internal.pageSize.getHeight();

// Dark navy background
doc.setFillColor(6, 11, 25);
doc.rect(0, 0, pageW, pageH, "F");

// Title
doc.setTextColor(255, 255, 255);
doc.setFont("helvetica", "bold");
doc.setFontSize(18);
doc.text("CloudWise — Cloud Architecture & Data Flow Diagram", pageW / 2, 16, { align: "center" });

doc.setFont("helvetica", "normal");
doc.setFontSize(10);
doc.setTextColor(148, 163, 184);
doc.text(
  "ABES Cloud Hackathon 2026 | Problem Statement 2 | Zero-Cost Stateless Serverless Stack",
  pageW / 2,
  23,
  { align: "center" }
);

function drawBox(x, y, w, h, title, subtitle, badge, borderColor) {
  doc.setFillColor(13, 21, 43);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.6);
  doc.roundedRect(x, y, w, h, 3, 3, "FD");

  // Badge
  if (badge) {
    doc.setFillColor(...borderColor);
    doc.roundedRect(x + w - 34, y + 3, 31, 6, 1.5, 1.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(badge, x + w - 18.5, y + 7.2, { align: "center" });
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(title, x + 5, y + 9);

  doc.setTextColor(186, 200, 224);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const lines = doc.splitTextToSize(subtitle, w - 10);
  doc.text(lines, x + 5, y + 16);
}

function drawArrowDown(x, y1, y2, label) {
  doc.setDrawColor(129, 140, 248);
  doc.setLineWidth(0.6);
  doc.line(x, y1, x, y2);
  // Arrowhead
  doc.line(x - 2, y2 - 2.5, x, y2);
  doc.line(x + 2, y2 - 2.5, x, y2);
  if (label) {
    doc.setTextColor(165, 180, 252);
    doc.setFontSize(7.5);
    doc.text(label, x + 3, (y1 + y2) / 2 + 1);
  }
}

const centerX = pageW / 2;

// 1. User
drawBox(
  centerX - 45,
  30,
  90,
  20,
  "End User / Startup / Evaluator",
  "Desktop, Tablet, or Mobile Browser (HTTPS)",
  "Client",
  [56, 189, 248]
);
drawArrowDown(centerX, 50, 58, "HTTPS Request");

// 2. Next.js Frontend (Vercel)
drawBox(
  centerX - 75,
  58,
  150,
  24,
  "Next.js Frontend (Vercel Hobby)",
  "React + TypeScript + Tailwind CSS + Recharts | Interactive Dashboard, Workload Form, PDF Export, /scenario/[id]",
  "PaaS",
  [99, 102, 241]
);
drawArrowDown(centerX, 82, 90, "REST JSON (/api/estimate, /api/scenarios, /health)");

// 3. Next.js REST API (Vercel Serverless Functions)
drawBox(
  centerX - 85,
  90,
  170,
  24,
  "Next.js REST API (Vercel Serverless Functions)",
  "Stateless Route Handlers: GET /health, POST /api/estimate, GET/POST /api/scenarios, GET/DELETE /api/scenarios/[id]",
  "PaaS / FaaS",
  [139, 92, 246]
);

// Arrows to 3 Engines
drawArrowDown(centerX - 65, 114, 124, "");
drawArrowDown(centerX, 114, 124, "");
drawArrowDown(centerX + 65, 114, 124, "");

// 4. Three Core Engines
drawBox(
  22,
  124,
  80,
  28,
  "Recommendation Engine",
  "Rule-based Service (IaaS/PaaS/SaaS) & Deployment (Public/Private/Hybrid/Community) advisor.",
  "Logic",
  [16, 185, 129]
);
drawBox(
  108,
  124,
  80,
  28,
  "Cost Calculation Engine",
  "720-hr 5-option comparison, Mixed IaaS optimizer & 60-mo Break-Even using cloudConfig.ts.",
  "Logic",
  [16, 185, 129]
);
drawBox(
  194,
  124,
  80,
  28,
  "Auto-Scaling Engine",
  "24-hr elasticity simulator: 70% target, min 1 instance, 1-hr scale-up delay, SLA breaches.",
  "Logic",
  [16, 185, 129]
);

drawArrowDown(centerX, 152, 162, "Supabase JS Client (HTTPS / TLS)");

// 5. Supabase PostgreSQL
drawBox(
  centerX - 75,
  162,
  150,
  22,
  "Supabase PostgreSQL (Free Tier)",
  "Managed Cloud Database | Persists scenarios table (id, scenario_name, JSONB payloads, created_at)",
  "DBaaS / PaaS",
  [16, 185, 129]
);

// Footer note
doc.setTextColor(148, 163, 184);
doc.setFontSize(8);
doc.text(
  "Why each service: Vercel Hobby hosts both SSR/static UI & stateless serverless APIs with zero-cost auto-scaling; Supabase Free provides managed PostgreSQL persistence.",
  pageW / 2,
  196,
  { align: "center" }
);

const outDir = path.resolve("docs");
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "architecture-diagram.pdf");
const buffer = Buffer.from(doc.output("arraybuffer"));
fs.writeFileSync(outPath, buffer);
console.log("Generated:", outPath);

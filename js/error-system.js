const SEVERITY_META = {
  info: { label: "معلومة", prefix: "" },
  warn: { label: "تنبيه", prefix: "تنبيه: " },
  error: { label: "خطأ", prefix: "خطأ: " },
  fatal: { label: "عطل حرج", prefix: "عطل حرج: " }
};

export class ErrorSystem {
  constructor(options = {}) {
    this.statusEl = options.statusEl || null;
    this.logContainerEl = options.logContainerEl || null;
    this.maxLogs = options.maxLogs || 12;
    this.logs = [];
    this.installed = false;
  }

  attachElements({ statusEl, logContainerEl } = {}) {
    if (statusEl) this.statusEl = statusEl;
    if (logContainerEl) this.logContainerEl = logContainerEl;
    this.renderLog();
  }

  formatError(err, fallbackMessage = "حدث خطأ غير متوقع") {
    if (!err) return fallbackMessage;
    if (typeof err === "string") return err.trim() || fallbackMessage;
    const msg = err.message || err.reason?.message || String(err.reason || err);
    return String(msg || fallbackMessage).trim();
  }

  push(entry = {}) {
    const severity = SEVERITY_META[entry.severity] ? entry.severity : "error";
    const source = entry.source ? `[${entry.source}] ` : "";
    const location =
      entry.file && entry.line
        ? ` (${entry.file.split("/").pop()}:${entry.line})`
        : entry.file
        ? ` (${entry.file.split("/").pop()})`
        : "";
    const detail = this.formatError(entry.error ?? entry.message);
    const meta = SEVERITY_META[severity];
    const formatted = `${meta.prefix}${source}${detail}${location}`.trim();

    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      time: new Date().toLocaleTimeString("ar-EG", { hour12: false }),
      severity,
      source: entry.source || "عام",
      message: detail,
      formatted
    };

    this.logs.unshift(record);
    if (this.logs.length > this.maxLogs) {
      this.logs.length = this.maxLogs;
    }

    if (this.statusEl) {
      this.statusEl.textContent = formatted;
      this.statusEl.dataset.severity = severity;
    }

    if (severity === "fatal" || severity === "error") {
      console.error(`[خط ونور | ${record.source}]`, entry.error || detail);
    } else if (severity === "warn") {
      console.warn(`[خط ونور | ${record.source}]`, detail);
    }

    this.renderLog();
    return record;
  }

  info(message, source = "النظام") {
    return this.push({ severity: "info", source, message });
  }

  warn(message, source = "النظام") {
    return this.push({ severity: "warn", source, message });
  }

  error(source, err, extra = {}) {
    return this.push({
      severity: "error",
      source,
      error: err,
      ...extra
    });
  }

  fatal(source, err, extra = {}) {
    return this.push({
      severity: "fatal",
      source,
      error: err,
      ...extra
    });
  }

  clear() {
    this.logs = [];
    if (this.statusEl) {
      this.statusEl.textContent = "تم مسح سجل الأخطاء.";
      this.statusEl.dataset.severity = "info";
    }
    this.renderLog();
  }

  renderLog() {
    if (!this.logContainerEl) return;
    if (!this.logs.length) {
      this.logContainerEl.innerHTML = `<div class="err-empty">لا توجد أخطاء مسجلة.</div>`;
      return;
    }

    this.logContainerEl.innerHTML = this.logs
      .map(
        (item) => `
        <div class="err-item err-${item.severity}">
          <span class="err-time">${item.time}</span>
          <span class="err-msg">${item.formatted}</span>
        </div>
      `
      )
      .join("");
  }

  installGlobalHandlers() {
    if (this.installed) return;
    this.installed = true;

    window.addEventListener("error", (event) => {
      if (event.target && event.target !== window && event.target.tagName) {
        const tag = event.target.tagName.toLowerCase();
        const src = event.target.src || event.target.href || "";
        this.error("تحميل مورد", `فشل تحميل عنصر <${tag}> ${src}`.trim());
        return;
      }

      this.error("تشغيل المتصفح", event.error || event.message || "خطأ في السكريبت", {
        file: event.filename || "",
        line: event.lineno || 0
      });
    });

    window.addEventListener("unhandledrejection", (event) => {
      this.error("وعد غير معالج", event.reason || "رفض Promise بدون معالجة");
    });
  }
}

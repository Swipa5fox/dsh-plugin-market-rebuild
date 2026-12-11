/**
 * @swipa5fox/dsh-plugin-market browser half.
 *
 * A DSH client bundle: the shell's module loader runs this file, which only
 * registers a factory. The factory returns a Cordis plugin (`inject` + `apply`)
 * whose `apply` registers a left-sidebar entry and its matching main view.
 *
 * Local modification: the list/detail presentation now follows the upstream
 * awesome-dsh-plugin detail page (breadcrumb → plate header → description →
 * install panel → README panel → links panel → related panel), and a whole card
 * click opens that detail page in-app instead of leaving for the website.
 */
window.__ModuleLoader__.load({
  id: '@swipa5fox/dsh-plugin-market',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')

    const API_LIST = '/swipa5fox-market/list'
    const API_INSTALL = '/swipa5fox-market/install'
    const API_UNINSTALL = '/swipa5fox-market/uninstall'
    const API_RELOAD = '/swipa5fox-market/reload'
    const API_BUSY = '/swipa5fox-market/busy'
    const PAGE = 100
// Bumped with package.json so a screenshot shows which client bundle the page runs.
const BUILD_TAG = 'v0.2.4'
    const LIST_URL = 'https://github.com/awesome-dsh-plugin/awesome-dsh-plugin'
    const SRC_URL = 'https://awesome-dsh-plugin.com/plugins.json'
    const README_LIMIT = 240000

    const CSS = [
      /* ── shell ── */
      '.dsxpm-page{height:100%;min-height:0;min-width:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}',
      '.dsxpm-page-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}',
      '.dsxpm-page-content{box-sizing:border-box;width:100%;max-width:1240px;margin:0 auto;padding:26px clamp(18px,3.2vw,44px) 72px}',
      '.dsxpm-root{display:flex;flex-direction:column;gap:16px;padding:0;color:var(--dsw-alias-label-primary);font-size:13px;--dsxpm-tint:var(--dsw-alias-bg-module-platform,#f4f5f7);--dsxpm-line:var(--dsw-alias-border-l2,#0000001a);--dsxpm-accent:var(--dsw-alias-brand-primary-new-color,#4176e6)}',
      '.dsxpm-i{flex:none;display:inline-block;vertical-align:-2px}',

      /* ── page header ── */
      '.dsxpm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap}',
      '.dsxpm-head-text{flex:1;min-width:220px}',
      '.dsxpm-title{font-size:24px;line-height:1.25;font-weight:650;margin:0;letter-spacing:-.02em}',
      '.dsxpm-subtitle{margin:8px 0 0;font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-secondary);max-width:64ch}',
      '.dsxpm-ver{margin-left:8px;font-size:10.5px;font-weight:600;letter-spacing:.04em;padding:2px 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-secondary);vertical-align:3px}',
      '.dsxpm-head-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}',

      /* ── buttons ── */
      '.dsxpm-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:8px;height:30px;padding:0 11px;font-family:inherit;font-size:12px;line-height:1;white-space:nowrap;transition:border-color .14s ease,color .14s ease,background .14s ease,opacity .14s ease}',
      '.dsxpm-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}',
      '.dsxpm-btn:disabled{opacity:.42;cursor:not-allowed}',
      '.dsxpm-btn-on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}',
      '.dsxpm-btn-lg{height:34px;padding:0 16px;font-size:13px;border-radius:9px}',
      '.dsxpm-btn-sm{height:26px;padding:0 9px;font-size:11.5px;border-radius:7px}',
      '.dsxpm-btn-primary{background:var(--dsxpm-accent);border-color:var(--dsxpm-accent);color:#fff;font-weight:600;box-shadow:0 1px 2px rgba(65,118,230,.24)}',
      '.dsxpm-btn-primary:hover:not(:disabled){filter:brightness(.93)}',
      '.dsxpm-btn-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1);opacity:.88}',
      '.dsxpm-btn-ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-btn-ghost:hover:not(:disabled){border-color:var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.dsxpm-btn-danger{border-color:var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-state-error-primary)}',
      '.dsxpm-btn-danger:hover:not(:disabled){border-color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-bg-layer-1);opacity:.92}',
      '.dsxpm-btn-busy-danger,.dsxpm-btn-busy-danger:disabled{opacity:1;font-weight:600;cursor:progress;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}',

      /* ── segmented tabs ── */
      '.dsxpm-tabs{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--dsxpm-line);border-radius:10px;background:var(--dsxpm-tint)}',
      '.dsxpm-tab{display:inline-flex;align-items:center;gap:6px;cursor:pointer;border:none;background:none;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12.5px;line-height:1;padding:7px 13px;border-radius:8px;transition:background .14s ease,color .14s ease}',
      '.dsxpm-tab:hover{color:var(--dsw-alias-label-primary)}',
      '.dsxpm-tab-on{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.09)}',
      '.dsxpm-tab-n{font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-radius:999px;padding:1px 6px;line-height:1.5}',
      '.dsxpm-tab-on .dsxpm-tab-n{background:transparent;color:var(--dsxpm-accent)}',

      /* ── sticky toolbar ── */
      '.dsxpm-toolbar{position:sticky;top:0;z-index:30;display:flex;flex-direction:column;gap:10px;padding:12px 0;margin-top:-12px;background:var(--dsw-alias-bg-layer-1);border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.dsxpm-toolbar-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px}',
      '.dsxpm-spacer{flex:1;min-width:0}',
      '.dsxpm-search{position:relative;display:flex;align-items:center;flex:1 1 240px;min-width:190px}',
      '.dsxpm-search>svg{position:absolute;left:10px;color:var(--dsw-alias-label-secondary);pointer-events:none}',
      '.dsxpm-input{box-sizing:border-box;width:100%;height:32px;background:var(--dsxpm-tint);border:1px solid var(--dsxpm-line);border-radius:8px;padding:0 10px 0 30px;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12px;line-height:1;outline:none;transition:border-color .14s ease,background .14s ease}',
      '.dsxpm-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.85}',
      '.dsxpm-input:focus{border-color:var(--dsxpm-accent);background:var(--dsw-alias-bg-layer-1);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsxpm-accent) 14%,transparent)}',
      '.dsxpm-select{height:32px;background:var(--dsxpm-tint);border:1px solid var(--dsxpm-line);border-radius:8px;padding:0 8px;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12px;line-height:1;outline:none;cursor:pointer}',
      '.dsxpm-select:focus{border-color:var(--dsxpm-accent)}',
      '.dsxpm-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',

      /* ── state line + notices ── */
      '.dsxpm-stats{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.7}',
      '.dsxpm-stat{display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums}',
      '.dsxpm-stat b{font-weight:600;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}',
      '.dsxpm-notice{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid var(--dsxpm-line);border-radius:10px;background:var(--dsxpm-tint);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65;word-break:break-word}',
      '.dsxpm-notice>svg{margin-top:2px}',
      '.dsxpm-notice-info{border-color:var(--dsxpm-line)}',
      '.dsxpm-notice-warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}',
      '.dsxpm-notice-error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}',
      '.dsxpm-notice-ok{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}',
      '.dsxpm-meta{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65}',
      '.dsxpm-log{white-space:pre-wrap;word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.55;background:var(--dsxpm-tint);border:1px solid var(--dsxpm-line);border-radius:8px;padding:10px 12px;max-height:240px;overflow:auto;margin-top:8px;color:var(--dsw-alias-label-secondary)}',

      /* ── one-click update banner ── */
      '.dsxpm-bulk{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:14px 16px;border:1px solid var(--dsxpm-accent);border-radius:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsxpm-accent) 6%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1))}',
      '.dsxpm-bulk-main{flex:1 1 260px;min-width:0}',
      '.dsxpm-bulk-title{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.dsxpm-bulk-bar{margin-top:9px;height:5px;border-radius:3px;background:var(--dsw-alias-bg-layer-3);overflow:hidden}',
      '.dsxpm-bulk-bar i{display:block;height:100%;border-radius:3px;background:var(--dsw-alias-brand-primary);transition:width .3s ease}',
      '.dsxpm-bulk .dsxpm-btn-primary{flex:none}',

      /* ── job / result card ── */
      '.dsxpm-job{display:flex;gap:10px;padding:14px 16px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsxpm-job-ico{width:26px;height:26px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-success-primary)}',
      '.dsxpm-job-ico-warn{color:var(--dsw-alias-state-warn-primary)}',
      '.dsxpm-job-title{font-weight:600;font-size:12.5px;line-height:1.6}',

      /* ── card grid ── */
      '.dsxpm-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}',
      '.dsxpm-card{position:relative;display:flex;flex-direction:column;gap:10px;border:1px solid var(--dsxpm-line);border-radius:12px;padding:14px 16px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 1px 2px rgba(0,0,0,.03);cursor:pointer;transition:border-color .14s ease,box-shadow .14s ease,transform .14s ease}',
      '.dsxpm-card:hover{border-color:var(--dsxpm-accent);box-shadow:0 6px 22px rgba(15,17,21,.10);transform:translateY(-1px)}',
      '.dsxpm-card:focus-visible{outline:2px solid var(--dsxpm-accent);outline-offset:2px}',
      '.dsxpm-card-on{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 42%,var(--dsxpm-line))}',
      '.dsxpm-card-on:hover{border-color:var(--dsxpm-accent)}',
      '.dsxpm-card-head{display:flex;align-items:flex-start;gap:8px}',
      '.dsxpm-card-title{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px}',
      '.dsxpm-name{font-size:14.5px;font-weight:640;letter-spacing:-.005em;word-break:break-all}',
      '.dsxpm-owner{color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:400}',
      '.dsxpm-desc{margin:0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.6;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.dsxpm-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-chip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;background:var(--dsxpm-tint);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.dsxpm-cat{color:var(--dsxpm-accent);font-weight:500}',
      '.dsxpm-installed{color:var(--dsw-alias-state-success-primary);font-weight:600}',
      '.dsxpm-update{color:var(--dsw-alias-state-warn-primary);font-weight:600}',
      '.dsxpm-card-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}',
      '.dsxpm-card-actions{display:flex;align-items:center;gap:6px;flex:none}',

      /* ── empty state ── */
      '.dsxpm-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:48px 18px;border:1px dashed var(--dsxpm-line);border-radius:12px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.7;text-align:center}',
      '.dsxpm-empty-ico{color:var(--dsw-alias-label-secondary);opacity:.55;margin-bottom:2px}',

      /* ── detail: top, hero, two columns ── */
      '.dsxpm-detail{display:flex;flex-direction:column;gap:18px}',
      '.dsxpm-detail-top{display:flex;align-items:center;gap:14px;flex-wrap:wrap}',
      '.dsxpm-back{display:inline-flex;align-items:center;gap:5px;cursor:pointer;border:none;background:none;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12.5px;line-height:1;padding:4px 0}',
      '.dsxpm-back:hover{color:var(--dsw-alias-brand-primary)}',
      '.dsxpm-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-crumbs button{cursor:pointer;border:none;background:none;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12px;padding:0}',
      '.dsxpm-crumbs button:hover{color:var(--dsw-alias-brand-primary);text-decoration:underline}',
      '.dsxpm-crumbs .sep{opacity:.45}',
      '.dsxpm-crumbs .here{color:var(--dsw-alias-label-primary)}',
      '.dsxpm-hero{display:flex;flex-direction:column;gap:10px}',
      '.dsxpm-kicker{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--dsw-alias-brand-primary);margin:0}',
      '.dsxpm-h1{font-size:28px;line-height:1.2;font-weight:650;letter-spacing:-.02em;margin:0;word-break:break-word}',
      '.dsxpm-specs{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-spec{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:3px 10px;background:var(--dsw-alias-bg-layer-1);font-variant-numeric:tabular-nums;line-height:1.5}',
      '.dsxpm-spec-ok{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}',
      '.dsxpm-spec-warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}',
      '.dsxpm-detail-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:18px;align-items:start}',
      '.dsxpm-detail-main{display:flex;flex-direction:column;gap:16px;min-width:0}',
      '.dsxpm-aside{position:sticky;top:16px;display:flex;flex-direction:column;gap:14px;min-width:0}',
      '.dsxpm-lede{margin:0;font-size:13.5px;line-height:1.8;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;word-break:break-word}',

      /* ── panels ── */
      '.dsxpm-panel{border:1px solid var(--dsxpm-line);border-radius:12px;padding:16px 18px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 1px 2px rgba(0,0,0,.03);min-width:0}',
      '.dsxpm-panel>h3{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;letter-spacing:.02em;margin:0 0 12px}',
      '.dsxpm-panel-accent{border-color:var(--dsxpm-accent);background:var(--dsw-alias-bg-layer-1);box-shadow:0 2px 10px rgba(65,118,230,.10)}',
      '.dsxpm-hint{margin:10px 0 0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.65}',
      '.dsxpm-cmd{display:block;background:var(--dsxpm-tint);border:1px solid var(--dsxpm-line);border-radius:8px;padding:10px 12px}',
      '.dsxpm-cmd code{min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}',
      '.dsxpm-links{display:flex;flex-wrap:wrap;gap:8px}',
      '.dsxpm-links a{display:inline-flex;align-items:center;gap:5px;color:var(--dsxpm-accent);text-decoration:none;border:1px solid var(--dsxpm-line);border-radius:8px;padding:5px 10px;font-size:11.5px;line-height:1.5}',
      '.dsxpm-links a:hover{border-color:var(--dsxpm-accent);background:color-mix(in srgb,var(--dsxpm-accent) 7%,transparent)}',
      '.dsxpm-rel{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1px}',
      '.dsxpm-rel li{display:flex;align-items:baseline;gap:8px;padding:7px 8px;border-radius:8px;cursor:pointer;min-width:0}',
      '.dsxpm-rel li:hover{background:var(--dsw-alias-bg-layer-2)}',
      '.dsxpm-rel .nm{font-weight:600;font-size:12.5px;white-space:nowrap}',
      '.dsxpm-rel .ds{flex:1;min-width:0;color:var(--dsw-alias-label-secondary);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsxpm-rel .st{color:var(--dsw-alias-label-secondary);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.dsxpm-more{display:flex;justify-content:center;padding:4px 0 0}',
      '@media (max-width:940px){.dsxpm-detail-grid{grid-template-columns:minmax(0,1fr)}.dsxpm-aside{position:static}}',

      /* ── markdown ── */
      '.dsxpm-md{font-size:13px;line-height:1.72;color:var(--dsw-alias-label-primary);word-break:break-word;overflow-wrap:anywhere}',
      '.dsxpm-md>*:first-child{margin-top:0}',
      '.dsxpm-md p{margin:0 0 .75em;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-md h2,.dsxpm-md h3,.dsxpm-md h4,.dsxpm-md h5{font-size:14px;margin:1.2em 0 .5em;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.dsxpm-md ul,.dsxpm-md ol{margin:.2em 0 .9em;padding-left:1.45em;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-md li{margin:.2em 0}',
      '.dsxpm-md a{color:var(--dsw-alias-brand-primary);text-decoration:none}',
      '.dsxpm-md a:hover{text-decoration:underline}',
      '.dsxpm-md code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:4px;padding:0 4px}',
      '.dsxpm-md pre{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:11px 13px;overflow:auto;margin:.4em 0 .9em}',
      '.dsxpm-md pre code{background:none;border:none;padding:0;font-size:11.5px;line-height:1.6;white-space:pre}',
      '.dsxpm-md blockquote{margin:.5em 0 .9em;padding:2px 12px;border-left:3px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-md-tablewrap{overflow-x:auto;margin:.4em 0 1em}',
      '.dsxpm-md table{width:100%;border-collapse:collapse;font-size:12px}',
      '.dsxpm-md th,.dsxpm-md td{border:1px solid var(--dsw-alias-border-l1);padding:5px 9px;text-align:left;vertical-align:top;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-md th{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600;white-space:nowrap}',
      '.dsxpm-md img{max-width:100%;height:auto;border-radius:6px}',
      '.dsxpm-md hr{border:none;border-top:1px solid var(--dsw-alias-border-l1);margin:1.1em 0}',
      '.dsxpm-md-more{margin-top:8px}',
      '.dsxpm-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}',
      '.dsxpm-panel-head>h3{display:flex;align-items:center;gap:6px;margin:0;font-size:12px;font-weight:600;letter-spacing:.02em}',
      '.dsxpm-md-task{list-style:none;margin-left:-1.1em}',
      '.dsxpm-md-lang{text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px;cursor:pointer}',

      /* ── reader overlay ── */
      '.dsxpm-viewer{position:fixed;inset:0;z-index:60;background:rgba(15,18,22,.46);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:24px}',
      '.dsxpm-viewer-panel{display:flex;flex-direction:column;width:min(980px,94vw);height:min(86vh,900px);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.32);overflow:hidden}',
      '.dsxpm-viewer-head{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}',
      '.dsxpm-viewer-title{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:44%}',
      '.dsxpm-viewer-tools{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}',
      '.dsxpm-viewer-body{flex:1;overflow:auto;padding:20px 28px 36px}',
      '.dsxpm-md-viewer{max-width:820px;margin:0 auto;font-size:13.5px}',
      '.dsxpm-md-viewer p,.dsxpm-md-viewer li{color:var(--dsw-alias-label-primary);line-height:1.78}',
      '.dsxpm-md-viewer h2{font-size:18px;margin-top:1.5em}',
      '.dsxpm-md-viewer h3{font-size:15.5px}',
      '.dsxpm-md-viewer pre{padding:12px 14px}',
      '.dsxpm-viewer-source{margin:0;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary)}',
      '.dsxpm-stack{display:flex;flex-direction:column;gap:8px;margin-top:12px}',
      '.dsxpm-confirm{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsxpm-confirm-text{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary)}',
      '.dsxpm-confirm-text code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;background:var(--dsw-alias-bg-layer-2);border-radius:4px;padding:0 4px}',
      '.dsxpm-trend{color:var(--dsw-alias-state-success-primary);font-variant-numeric:tabular-nums}',
      '.dsxpm-trend-down{color:var(--dsw-alias-state-error-primary)}',
      '.dsxpm-flag{border-color:var(--dsw-alias-state-warn-primary)!important;color:var(--dsw-alias-state-warn-primary);font-weight:600;cursor:help}',
      '.dsxpm-notice a{color:var(--dsw-alias-brand-primary);text-decoration:none}',
      '.dsxpm-notice a:hover{text-decoration:underline}',
    ].join('\n')

    function insertCss () {
      if (typeof document === 'undefined') return
      const id = '@swipa5fox/swipa5fox-market/styles.css'
      // Remove every tag this plugin ever injected, not just the first id match: a
      // hot-swapped module can leave an older generation's sheet in the document,
      // and an equal-specificity rule from it would win whenever it sits later.
      const stale = document.querySelectorAll('style[data-plugin-css=' + JSON.stringify(id) + ']')
      for (let i = 0; i < stale.length; i += 1) stale[i].remove()
      const tag = document.createElement('style')
      tag.dataset.plugin = '@swipa5fox/dsh-plugin-market'
      tag.dataset.pluginCss = id
      tag.textContent = CSS
      document.head.appendChild(tag)
    }

    const el = (type, props, children) => React.createElement.apply(null, [type, props].concat(children === undefined ? [] : children))

    function fmt (n) {
      const v = typeof n === 'number' ? n : Number(n)
      if (!isFinite(v) || v <= 0) return '0'
      if (v >= 1000000) return (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'M'
      if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
      return String(v)
    }

    function age (ts) {
      if (!ts) return ''
      const mins = Math.floor((Date.now() - Number(ts)) / 60000)
      if (!isFinite(mins) || mins < 0) return ''
      if (mins < 1) return '刚刚'
      if (mins < 60) return mins + ' 分钟前'
      const h = Math.floor(mins / 60)
      if (h < 24) return h + ' 小时前'
      return Math.floor(h / 24) + ' 天前'
    }

    const textOf = (v) => (v === null || v === undefined ? '' : typeof v === 'string' ? v : String(v))

    // Only http(s) targets are ever rendered as clickable links; anything else
    // (javascript:, data:, relative junk from a README) degrades to plain text.
    function safeUrl (u) {
      const s = textOf(u).trim()
      return /^https?:\/\/[^\s]+$/i.test(s) ? s : ''
    }

    function repoOf (url) {
      const u = textOf(url).trim()
      const m = /^https?:\/\/github\.com\/([^/\s?#]+)\/([^/\s?#]+)(?:\/([^\s?#]*))?/i.exec(u)
      if (m === null) return null
      const owner = m[1]
      const repo = m[2].replace(/\.git$/i, '')
      // A catalog entry for a package inside a monorepo points at
      // /owner/repo/tree/<branch>/<dir>; that directory is where its README lives.
      let dir = ''
      const tree = /^tree\/[^/]+\/(.+)$/.exec(m[3] || '')
      if (tree !== null) dir = textOf(tree[1]).replace(/^\/+|\/+$/g, '')
      return { owner: owner, repo: repo, dir: dir }
    }

    // The catalog's `install` string is written for the web profile; in-app the
    // command is rebuilt against the plugin's npm name / GitHub repo instead.
    function installCommand (item) {
      const npm = textOf(item.npm).trim()
      if (npm !== '') return 'dsh plugin add ' + shellArg(npm + (item.version ? '@' + textOf(item.version) : ''))
      const repo = repoOf(item.url)
      if (repo !== null) return 'dsh plugin add ' + shellArg('github:' + repo.owner + '/' + repo.repo)
      return textOf(item.install)
    }

    // A Windows path routinely contains a space ("C:\Program Files\…"), and a
    // `file:` spec carries that path verbatim; copied into cmd or PowerShell an
    // unquoted one splits at the first space, so quote anything with whitespace.
    function shellArg (value) {
      const s = textOf(value)
      return /\s/.test(s) ? '"' + s.split('"').join('') + '"' : s
    }

    function copyText (text) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          return navigator.clipboard.writeText(String(text))
        }
      } catch (e) { /* fall through */ }
      try {
        if (typeof document === 'undefined') return Promise.resolve()
        const ta = document.createElement('textarea')
        ta.value = String(text)
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      } catch (e) { /* ignore */ }
      return Promise.resolve()
    }

    function scrollTop () {
      try {
        const box = document.querySelector('.dsxpm-page-scroll')
        if (box !== null) box.scrollTop = 0
      } catch (e) { /* ignore */ }
    }

    async function getList (query) {
      const params = new URLSearchParams({
        category: query.category,
        q: query.q,
        sort: query.sort,
        only: query.only,
        limit: String(PAGE),
        offset: String(query.offset),
      })
      if (query.bypass) params.set('bypass', '1')
      const res = await fetch(API_LIST + '?' + params.toString(), { headers: { accept: 'application/json' } })
      const body = await res.json().catch(() => null)
      if (body === null) return { ok: false, message: 'Host 返回了无法解析的内容（HTTP ' + res.status + '）' }
      return body
    }

    async function postInstall (spec, name, version, update) {
      const res = await fetch(API_INSTALL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ install: spec, name, version, update: update === true }),
      })
      const body = await res.json().catch(() => null)
      if (body === null) return { ok: false, message: 'Host 返回了无法解析的内容（HTTP ' + res.status + '）' }
      return body
    }

    // Removal takes a package NAME, never the catalog's install command: the host only
    // removes names the profile manifest already lists, and this is the only shape that
    // reaches it. `installedAs` is the dependency that actually matches the row.
    async function postUninstall (name) {
      const res = await fetch(API_UNINSTALL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const body = await res.json().catch(() => null)
      if (body === null) return { ok: false, message: 'Host 返回了无法解析的内容（HTTP ' + res.status + '）' }
      return body
    }

    /** The dependency name that matches a catalog row, or '' when nothing does. */
    function packageOf (item) {
      const as = textOf(item && item.installedAs).trim()
      if (as !== '') return as
      const npm = textOf(item && item.npm).trim()
      return npm
    }

    async function postReload () {
      const res = await fetch(API_RELOAD, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
      const body = await res.json().catch(() => null)
      if (body === null) return { ok: false, message: 'Host 返回了无法解析的内容（HTTP ' + res.status + '）' }
      return body
    }

    /* ── README loading ─────────────────────────────────────────────────── */

    const README_CACHE = new Map()

    function npmDocUrl (name) {
      return 'https://registry.npmjs.org/' + String(name).split('/').map(encodeURIComponent).join('/')
    }

    async function loadReadme (item) {
      const key = textOf(item.npm) + '|' + textOf(item.url)
      if (README_CACHE.has(key)) return README_CACHE.get(key)
      const done = (v) => { README_CACHE.set(key, v); return v }

      const npm = textOf(item.npm).trim()
      if (npm !== '') {
        try {
          const res = await fetch(npmDocUrl(npm), { headers: { accept: 'application/json' } })
          if (res.ok) {
            const doc = await res.json()
            const text = typeof doc.readme === 'string' ? doc.readme : ''
            if (text.trim() !== '') return done({ status: 'ok', text: text.slice(0, README_LIMIT), label: 'npm README' })
          }
        } catch (e) { /* fall through to GitHub */ }
      }

      const repo = repoOf(item.url)
      if (repo !== null) {
        // A package inside a monorepo keeps its README in its own directory.
        const names = ['README.md', 'README.zh.md', 'readme.md', 'README.markdown', 'README.mdx']
        for (const name of names) {
          const path = repo.dir === '' ? name : repo.dir + '/' + name
          try {
            const res = await fetch('https://raw.githubusercontent.com/' + repo.owner + '/' + repo.repo + '/HEAD/' + path, { headers: { accept: 'text/plain' } })
            if (res.ok) {
              const text = await res.text()
              if (text.trim() !== '') return done({ status: 'ok', text: text.slice(0, README_LIMIT), label: 'GitHub ' + path, file: path })
            }
          } catch (e) { /* try the next name */ }
        }
      }

      return done({ status: 'none' })
    }

    const README_FILE_CACHE = new Map()

    /** Load one named README file (README.zh.md and friends) straight from the repo. */
    async function loadReadmeFile (repo, file) {
      const clean = normPath(textOf(file))
      if (repo === null || clean === '') return { status: 'none' }
      const key = repo.owner + '/' + repo.repo + '@' + clean
      if (README_FILE_CACHE.has(key)) return README_FILE_CACHE.get(key)
      let result = { status: 'none' }
      try {
        const res = await fetch('https://raw.githubusercontent.com/' + repo.owner + '/' + repo.repo + '/HEAD/' + clean, { headers: { accept: 'text/plain' } })
        if (res.ok) {
          const text = await res.text()
          if (text.trim() !== '') result = { status: 'ok', text: text.slice(0, README_LIMIT), label: 'GitHub ' + clean, file: clean }
        }
      } catch (e) { /* treat as missing */ }
      README_FILE_CACHE.set(key, result)
      return result
    }

    /* ── a deliberately small markdown renderer ─────────────────────────── */

    // Everything is built as React nodes, so the README is escaped by default;
    // raw HTML is stripped rather than trusted.
    // Relative image/link paths in a README are resolved against the repository the
    // README came from; mdBlocks renders synchronously, so these two module-level
    // bases are set by the panel right before it calls in.
    let MD_BASE = ''
    let MD_LINK_BASE = ''
    // Which repo (and which README inside it) the text being rendered came from, so
    // readmeTarget can tell a sibling translation from an unrelated doc link.
    let MD_REPO = null

    function mdBaseFor (item, path) {
      const repo = repoOf(item && item.url)
      if (repo === null) return { raw: '', blob: '' }
      const p = textOf(path).replace(/^\/+/, '')
      const dir = dirOf(p)
      return {
        raw: 'https://raw.githubusercontent.com/' + repo.owner + '/' + repo.repo + '/HEAD/' + dir,
        blob: 'https://github.com/' + repo.owner + '/' + repo.repo + '/blob/HEAD/' + p,
      }
    }

    /** Turn a README-relative image path into something the browser can load. */
    function mdImageUrl (url) {
      const u = textOf(url).trim()
      if (u === '') return ''
      if (/^https?:\/\//i.test(u)) return u
      if (/^data:image\//i.test(u)) return u
      if (MD_BASE === '') return ''
      return MD_BASE + u.replace(/^\.?\//, '')
    }

    /** Links to files in the same repo point at GitHub's rendered blob view. */
    function mdLinkUrl (url) {
      const u = textOf(url).trim()
      if (u === '') return ''
      if (/^https?:\/\//i.test(u)) return u
      if (MD_LINK_BASE === '' || u.charAt(0) === '#') return ''
      return MD_LINK_BASE.replace(/[^/]*$/, '') + u.replace(/^\.?\//, '')
    }

    // A README's own language switch (`English | 中文`) is a link to a sibling README
    // file. Inside the app that should load the file in place — the same click GitHub
    // gives you — instead of bouncing to a blob page, so the panel installs a handler
    // and mdInline routes README-file links to it.
    let MD_ON_README = null

    // `English | 中文` is written three ways in the wild: a relative path
    // (`README.zh.md`), an absolute blob/raw URL, and raw HTML `<a href>"`. All three
    // name a sibling README of the same repo, so all three switch in place. A plain
    // document that merely ends in README.md (`docs/cases/x/README.md`) does not.
    const README_NAME = /^readme([._-][\w-]+)?\.(md|markdown|mdx)$/i
    const GITHUB_FILE = /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/([^/]+)\/(.+)$/i
    const RAW_FILE = /^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i

    function dirOf (file) {
      const path = textOf(file).replace(/^\/+/, '')
      return path.replace(/[^/]*$/, '')
    }

    // Resolve `.` and `..` inside a repository path.
    function normPath (path) {
      const parts = textOf(path).replace(/^\/+/, '').split('/')
      const out = []
      for (const part of parts) {
        if (part === '' || part === '.') continue
        if (part === '..') { out.pop(); continue }
        out.push(part)
      }
      return out.join('/')
    }

    function readmeTarget (url, repo) {
      if (repo === null) return null
      const u = textOf(url).trim()
      if (u === '' || u.charAt(0) === '#' || /^mailto:/i.test(u)) return null
      const currentDir = dirOf(textOf(repo.file))
      let owner = repo.owner
      let name = repo.repo
      let path = ''
      const absolute = GITHUB_FILE.exec(u) || RAW_FILE.exec(u)
      if (absolute !== null) {
        owner = absolute[1]
        name = absolute[2].replace(/\.git$/i, '')
        path = absolute[4]
        if (owner.toLowerCase() !== repo.owner.toLowerCase()) return null
        if (name.toLowerCase() !== repo.repo.toLowerCase()) return null
      } else {
        if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return null
        // A relative link is relative to the README it appears in, which for a
        // monorepo package is not the repository root.
        path = currentDir === '' ? u : currentDir + '/' + u
      }
      path = normPath(path.split('#')[0].split('?')[0])
      if (path === '' || !README_NAME.test(path.replace(/^.*\//, ''))) return null
      // Only the current README's own directory holds its translations; a README
      // under docs/ is an ordinary document, not a language switch.
      return dirOf(path) === currentDir ? { owner: owner, repo: name, path: path } : null
    }

    function mdImage (key, alt, src) {
      const url = safeUrl(mdImageUrl(src))
      if (url === '') return null
      return el('img', { key: key, className: 'dsxpm-md-img', src: url, alt: textOf(alt), loading: 'lazy' }, [])
    }

    // Block-level stripping leaves entities behind, and npm READMEs are full of
    // `&nbsp;` spacer lines. React escapes text nodes for us, so turning an entity
    // back into its character here stays safe: it is never parsed as markup again.
    function mdEnt (s) {
      if (s.indexOf('&') < 0) return s
      return textOf(s)
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&apos;/gi, "'")
        .replace(/&#(\d{1,7});/g, function (_, d) {
          const n = Number(d)
          return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
        })
        .replace(/&#x([0-9a-f]{1,6});/gi, function (_, h) {
          const n = parseInt(h, 16)
          return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
        })
    }

    // Everything is built as React nodes, so the README is escaped by default;
    // raw HTML is stripped rather than trusted.
    function mdInline (text) {
      const src = textOf(text)
      const out = []
      // Captured, not read at click time: the reader overlay renders after the panel
      // and installs its own handler, so a late global read would switch the wrong one.
      const onReadme = MD_ON_README
      const repo = MD_REPO
      // Badges are the one construct worth special-casing before a plain link:
      // `[![alt](img)](href)` is everywhere in READMEs and a link-first scan would
      // render the image markup literally.
      const re = /\[!\[([^\]]*)\]\(([^)\s]+)\)\]\(([^)\s]+)\)|!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]*)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*\n]+)\*|(https?:\/\/[^\s<>)]+)/g
      let last = 0
      let m
      let k = 0
      while ((m = re.exec(src)) !== null) {
        if (m.index > last) out.push(mdEnt(src.slice(last, m.index)))
        const key = 'i' + (k++)
        if (m[1] !== undefined) {
          const href = safeUrl(mdLinkUrl(m[3]))
          const img = mdImage(key, m[1], m[2])
          if (href !== '' && img !== null) out.push(el('a', { key, href: href, target: '_blank', rel: 'noreferrer' }, [img]))
          else if (img !== null) out.push(img)
          else out.push(mdEnt(textOf(m[1])))
        } else if (m[4] !== undefined) {
          const img = mdImage(key, m[4], m[5])
          if (img !== null) out.push(img)
          else if (m[4] !== '') out.push(mdEnt(textOf(m[4])))
        } else if (m[6] !== undefined) {
          const label = mdInline(m[6] || m[7])
          const target = onReadme === null ? null : readmeTarget(m[7], repo)
          if (target !== null) {
            out.push(el('a', {
              key,
              href: '#',
              className: 'dsxpm-md-lang',
              title: '在本页打开 ' + target.path,
              onClick: function (e) { e.preventDefault(); onReadme(target) },
            }, label))
          } else {
            const url = safeUrl(mdLinkUrl(m[7]))
            if (url !== '') out.push(el('a', { key, href: url, target: '_blank', rel: 'noreferrer' }, label))
            else out.push(label)
          }
        } else if (m[8] !== undefined) {
          out.push(el('code', { key }, [mdEnt(m[8])]))
        } else if (m[9] !== undefined) {
          out.push(el('strong', { key }, mdInline(m[9])))
        } else if (m[10] !== undefined) {
          out.push(el('strong', { key }, mdInline(m[10])))
        } else if (m[11] !== undefined) {
          out.push(el('del', { key }, mdInline(m[11])))
        } else if (m[12] !== undefined) {
          out.push(el('em', { key }, mdInline(m[12])))
        } else if (m[13] !== undefined) {
          out.push(el('a', { key, href: m[13], target: '_blank', rel: 'noreferrer' }, [mdEnt(m[13])]))
        }
        last = re.lastIndex
      }
      if (last < src.length) out.push(mdEnt(src.slice(last)))
      return out
    }

    // READMEs routinely centre their header with raw HTML, and the language switch is
    // often one of those anchors. Stripping tags outright left a dead `English · 中文`
    // line, so the two constructs that carry meaning survive as markdown; everything
    // else is still dropped rather than trusted.
    function mdHtml (src) {
      return textOf(src)
        .replace(/<img\b[^>]*>/gi, function (whole) {
          const srcAttr = /\bsrc\s*=\s*["']([^"']*)["']/i.exec(whole)
          if (srcAttr === null) return ''
          const altAttr = /\balt\s*=\s*["']([^"']*)["']/i.exec(whole)
          return '![' + (altAttr === null ? '' : altAttr[1]) + '](' + srcAttr[1] + ')'
        })
        .replace(/<a\b([^>]*)>(?:(?!<a\b)[\s\S])*?<\/a>/gi, function (whole, attrs) {
          const hrefAttr = /\bhref\s*=\s*["']([^"']*)["']/i.exec(attrs)
          const label = whole
            .replace(/<a\b[^>]*>/i, '')
            .replace(/<\/a>/i, '')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
          if (hrefAttr === null || label === '') return label
          // An anchor around an image is a badge; keep its markdown intact. Any other
          // label may contain brackets that would confuse the link parser.
          const safe = /^!\[[^\]]*\]\([^)]*\)$/.test(label) ? label : label.replace(/[[\]]/g, '')
          if (safe === '') return ''
          return '[' + safe + '](' + hrefAttr[1] + ')'
        })
    }

    function mdLines (src) {
      return mdHtml(src)
        .replace(/\r\n?/g, '\n')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .split('\n')
    }

    function mdBlocks (src) {
      const lines = mdLines(src)
      const out = []
      let key = 0
      let i = 0
      const listRe = /^\s*([-*+]|\d+[.)])\s+(.*)$/
      const blockStart = /^\s*(#{1,6}\s|```|~~~|>|\s*([-*+]|\d+[.)])\s|(-{3,}|\*{3,}|_{3,})\s*$)/
      while (i < lines.length) {
        const line = lines[i]
        if (/^\s*$/.test(line)) { i++; continue }

        const fence = /^\s*(```|~~~)/.exec(line)
        if (fence !== null) {
          const mark = fence[1]
          const buf = []
          i++
          // The closing fence may be indented like the opening one, so compare on the
          // trimmed line; otherwise the block never ends and the rest of the README
          // is shown as raw source.
          const close = new RegExp('^\\s*' + (mark === '```' ? '```' : '~~~'))
          while (i < lines.length && !close.test(lines[i])) { buf.push(lines[i]); i++ }
          i++
          out.push(el('pre', { key: 'pre' + (key++) }, [el('code', null, [mdEnt(buf.join('\n'))])]))
          continue
        }

        const h = /^(#{1,6})\s+(.*)$/.exec(line)
        if (h !== null) {
          const lvl = Math.min(h[1].length + 1, 5)
          out.push(el('h' + String(lvl), { key: 'h' + (key++) }, mdInline(h[2].trim())))
          i++
          continue
        }

        if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push(el('hr', { key: 'hr' + (key++) }, [])); i++; continue }

        if (/^\s*>/.test(line)) {
          const buf = []
          while (i < lines.length && /^\s*>/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++ }
          out.push(el('blockquote', { key: 'q' + (key++) }, [el('p', null, mdInline(buf.join(' ')))]))
          continue
        }

        if (listRe.test(line)) {
          const ordered = /^\s*\d/.test(line)
          const items = []
          // `- [x]` / `- [ ]` render as a check once, whatever the list depth.
          const listItem = function (text) {
            const task = /^\[([ xX])\]\s+/.exec(text)
            const mark = task === null ? '' : (task[1] === ' ' ? '☐ ' : '☑ ')
            const body = task === null ? text : text.slice(task[0].length)
            return el('li', { key: 'li' + (key++), className: task === null ? undefined : 'dsxpm-md-task' }, mdInline(mark + body))
          }
          while (i < lines.length && listRe.test(lines[i])) {
            const m = listRe.exec(lines[i])
            items.push(listItem(m[2]))
            i++
            // A continuation line (indented, not a new item) belongs to the item.
            while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !listRe.test(lines[i])) {
              items[items.length - 1] = listItem(m[2] + ' ' + lines[i].trim())
              i++
            }
          }
          out.push(el(ordered ? 'ol' : 'ul', { key: 'l' + (key++) }, items))
          continue
        }

        if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])) {
          const splitRow = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim() })
          const head = splitRow(line)
          i += 2
          const rows = []
          while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++ }
          out.push(el('div', { key: 'tw' + (key++), className: 'dsxpm-md-tablewrap' }, [el('table', null, [
            el('thead', null, [el('tr', null, head.map(function (c, ci) { return el('th', { key: 'h' + String(ci) }, mdInline(c)) }))]),
            el('tbody', null, rows.map(function (r, ri) {
              return el('tr', { key: 'r' + String(ri) }, head.map(function (_, ci) {
                return el('td', { key: 'c' + String(ci) }, mdInline(r[ci] === undefined ? '' : r[ci]))
              }))
            })),
          ])]))
          continue
        }

        const buf = [line]
        i++
        while (i < lines.length && !/^\s*$/.test(lines[i]) && !blockStart.test(lines[i])) { buf.push(lines[i]); i++ }
        out.push(el('p', { key: 'p' + (key++) }, mdInline(buf.join(' '))))
      }
      return out
    }

    function ReadmePanel (props) {
      const item = props.item
      const repo = repoOf(item.url)
      const repoUrl = repo === null ? '' : 'https://github.com/' + repo.owner + '/' + repo.repo
      const [state, setState] = React.useState({ status: 'loading' })
      const [switching, setSwitching] = React.useState('')
      const [switchError, setSwitchError] = React.useState('')

      React.useEffect(function () {
        let alive = true
        setState({ status: 'loading' })
        loadReadme(item).then(function (res) {
          if (alive) setState(res)
        }, function () {
          if (alive) setState({ status: 'none' })
        })
        return function () { alive = false }
      }, [item.npm, item.url])

      // GitHub's language switch is just a link to a sibling README file, so following
      // it here means fetching that file from the repo and swapping the text in place:
      // no page jump, no round trip through the catalog.
      function switchReadme (target) {
        const file = target === null || target === undefined ? '' : textOf(target.path)
        if (repo === null || file === '') return
        setSwitching(file)
        setSwitchError('')
        loadReadmeFile(repo, file).then(function (res) {
          setSwitching('')
          if (res && res.status === 'ok') {
            setState(res)
            return
          }
          // The link named a file the repo does not have (npm READMEs often link a
          // translation that was never committed). Keep the text on screen and say so,
          // instead of replacing the whole README with an empty notice.
          setSwitchError('仓库里没有 ' + file + '，已保留当前版本。')
        }, function () {
          setSwitching('')
          setSwitchError('读取 ' + file + ' 失败，已保留当前版本。')
        })
      }

      const bases = mdBaseFor(item, state.file || '')
      MD_BASE = bases.raw
      MD_LINK_BASE = bases.blob
      // The current README's path decides what a relative link means. An npm
      // README carries no path, so the package directory (empty for a plain repo)
      // is the one to use.
      const currentFile = textOf(state.file) || (repo === null ? '' : (repo.dir === '' ? 'README.md' : repo.dir + '/README.md'))
      MD_REPO = repo === null ? null : { owner: repo.owner, repo: repo.repo, file: currentFile }
      MD_ON_README = repo === null ? null : switchReadme

      let body
      if (state.status === 'loading') body = el('div', { className: 'dsxpm-meta' }, ['正在读取 README…'])
      else if (state.status === 'none') {
        body = el('div', { className: 'dsxpm-meta' }, [
          '这个插件没有可从 npm 或 GitHub 直接读取的 README。',
          el('div', { style: { marginTop: '6px' } }, [
            el('a', { className: 'dsxpm-link', href: String(item.url || item.page || LIST_URL), target: '_blank', rel: 'noreferrer' }, ['去仓库查看', ico('external', 'x', 11)]),
          ]),
        ])
      } else {
        body = el('div', { className: 'dsxpm-md' }, mdBlocks(state.text))
      }

      // No repo button here: the links panel at the bottom of the detail page already
      // carries GitHub, and this panel sits directly above it. The reader overlay is a
      // different story — it covers the page, so it keeps its own way out to the repo.
      const tools = []
      if (state.status === 'ok') {
        tools.push(el('button', {
          key: 'v',
          className: 'dsxpm-btn',
          title: '在阅读器里打开这份 README',
          onClick: function () {
            props.onOpenViewer({
              title: textOf(item.name),
              label: textOf(state.label),
              text: textOf(state.text),
              raw: bases.raw,
              blob: bases.blob,
              repo: repoUrl,
              owner: repo === null ? '' : repo.owner,
              name: repo === null ? '' : repo.repo,
              file: textOf(state.file),
            })
          },
        }, ['阅读器']))
      }

      const note = switching !== ''
        ? el('span', { className: 'dsxpm-meta', style: { fontWeight: 400, marginLeft: '8px' } }, ['正在切换到 ' + switching + '…'])
        : (state.status === 'ok' && state.label ? el('span', { className: 'dsxpm-meta', style: { fontWeight: 400, marginLeft: '8px' } }, ['（' + state.label + '）']) : null)

      const warn = switchError !== '' && switching === ''
        ? el('div', { className: 'dsxpm-notice dsxpm-notice-warn', style: { marginBottom: '10px' } }, [ico('alert', 'i'), switchError])
        : null

      return el('section', { className: 'dsxpm-panel' }, [
        el('div', { className: 'dsxpm-panel-head' }, [
          el('h3', null, ['README', note]),
          tools.length > 0 ? el('div', { className: 'dsxpm-viewer-tools' }, tools) : null,
        ]),
        warn,
        body,
      ])
    }

    /* ── Markdown reading view ───────────────────────────────────────────── */

    // A small, self-contained reader: the same renderer as the inline panel, plus a
    // source mode and copy, in an overlay that does not widen the page. Nothing is
    // loaded from the network — no md library, no highlight.js.
    function MarkdownViewer (props) {
      const doc = props.doc
      const [mode, setMode] = React.useState('rendered')
      const [copied, setCopied] = React.useState(false)
      // The reader owns its own text so a language switch inside the overlay keeps
      // the overlay in place instead of leaving stale content behind it.
      const [state, setState] = React.useState({ text: textOf(doc.text), label: textOf(doc.label), file: textOf(doc.file) })
      const [switching, setSwitching] = React.useState('')

      React.useEffect(function () {
        function onKey (e) { if (e.key === 'Escape') props.onClose() }
        window.addEventListener('keydown', onKey)
        return function () { window.removeEventListener('keydown', onKey) }
      }, [])

      const repo = textOf(doc.owner) === '' ? null : { owner: textOf(doc.owner), repo: textOf(doc.name) }

      function switchReadme (target) {
        const file = target === null || target === undefined ? '' : textOf(target.path)
        if (repo === null || file === '') return
        setSwitching(file)
        loadReadmeFile(repo, file).then(function (res) {
          setSwitching('')
          if (res && res.status === 'ok') setState({ text: textOf(res.text), label: textOf(res.label), file: file })
        }, function () { setSwitching('') })
      }

      function copy () {
        const text = state.text
        const done = function () {
          setCopied(true)
          setTimeout(function () { setCopied(false) }, 1400)
        }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, done)
            return
          }
        } catch (e) { /* fall through to execCommand */ }
        try {
          const area = document.createElement('textarea')
          area.value = text
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          document.execCommand('copy')
          document.body.removeChild(area)
          done()
        } catch (e) { /* nothing else to try */ }
      }

      MD_BASE = textOf(doc.raw)
      MD_LINK_BASE = textOf(doc.blob)
      // The overlay renders its own copy of the README, so it installs its own switch
      // handler and remembers which repo that text came from.
      MD_REPO = repo === null ? null : { owner: repo.owner, repo: repo.repo, file: state.file }
      MD_ON_README = repo === null ? null : switchReadme

      return el('div', {
        className: 'dsxpm-viewer',
        onClick: function (e) { if (e.target === e.currentTarget) props.onClose() },
      }, [
        el('div', { className: 'dsxpm-viewer-panel', role: 'dialog', 'aria-label': 'README 阅读器' }, [
          el('div', { className: 'dsxpm-viewer-head' }, [
            el('div', { className: 'dsxpm-viewer-title', title: doc.title }, [doc.title]),
            state.label !== '' ? el('span', { className: 'dsxpm-meta' }, [state.label]) : null,
            switching !== '' ? el('span', { className: 'dsxpm-meta' }, ['正在切换到 ' + switching + '…']) : null,
            el('div', { className: 'dsxpm-viewer-tools' }, [
              el('button', { className: 'dsxpm-btn' + (mode === 'rendered' ? ' dsxpm-btn-on' : ''), onClick: function () { setMode('rendered') } }, ['渲染']),
              el('button', { className: 'dsxpm-btn' + (mode === 'source' ? ' dsxpm-btn-on' : ''), onClick: function () { setMode('source') } }, ['源码']),
              doc.repo ? el('a', { className: 'dsxpm-btn', href: doc.repo, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, ['仓库', ico('external', 'x', 11)]) : null,
              el('button', { className: 'dsxpm-btn', onClick: copy }, [copied ? '已复制' : '复制']),
              el('button', { className: 'dsxpm-btn', onClick: props.onClose, title: '关闭（Esc）' }, ['关闭']),
            ]),
          ]),
          el('div', { className: 'dsxpm-viewer-body' }, mode === 'source'
            ? el('pre', { className: 'dsxpm-viewer-source' }, [state.text])
            : el('div', { className: 'dsxpm-md dsxpm-md-viewer' }, mdBlocks(state.text))),
        ]),
      ])
    }

    /* ── icons ──────────────────────────────────────────────────────────── */

    // Inline 14px stroke icons: no icon font, no network request, and every glyph
    // inherits `currentColor` so hover/disabled/danger states come for free.
    const ICO = {
      search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'm20 20-3.7-3.7'],
      // Circular arrows carry a right-angled flag rather than a chevron: at 13px a
      // chevron on the tangent blurs into a hook, while the corner stays legible and
      // is the shape every icon set uses for this control.
      refresh: ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
      // Two rotating arrows at 14px turn into a smudge, and 重载 profile is a restart,
      // not a sync: the power glyph says that with two strokes.
      reload: ['M12 3.2v8.2', 'M18.4 6.9a7.5 7.5 0 1 1-12.8 0'],
      // Solid triangles: a stroked chevron at 11px inside a chip turns into mush.
      up: [{ d: 'M12 6.6 18.4 15.4 5.6 15.4Z', fill: 'currentColor', stroke: 'none' }],
      down: [{ d: 'M12 17.4 18.4 8.6 5.6 8.6Z', fill: 'currentColor', stroke: 'none' }],
      external: ['M14 4h6v6', 'M20 4 11 13', 'M18 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H10'],
      globe: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M3.5 12h17', 'M12 3c2.5 2.4 4 5.6 4 9s-1.5 6.6-4 9c-2.5-2.4-4-5.6-4-9s1.5-6.6 4-9Z'],
      settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-2.88 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7.2 19.4l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7.2l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 10.3 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.88 1.2l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0 1.2 2.88H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z'],
      star: ['M12 3.8l2.6 5.3 5.9.86-4.25 4.14 1 5.9L12 17.2l-5.25 2.8 1-5.9L3.5 9.96l5.9-.86Z'],
      download: ['M12 4v10', 'm7.5 9.5 4.5 4.5 4.5-4.5', 'M4.5 19.5h15'],
      box: ['M20.5 8.2 12 3.6 3.5 8.2v7.6L12 20.4l8.5-4.6Z', 'm3.5 8.2 8.5 4.6 8.5-4.6', 'M12 12.8v7.6'],
      link: ['M10.5 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.8 6.5', 'M13.5 10.5a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.3-1.3'],
      layers: ['M12 3.5 3.5 8 12 12.5 20.5 8Z', 'm3.5 12.5 8.5 4.5 8.5-4.5', 'm3.5 16.5 8.5 4.5 8.5-4.5'],
      copy: ['M9.5 9.5h9v9h-9Z', 'M15 9.5v-4a1.5 1.5 0 0 0-1.5-1.5h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15h4'],
      back: ['m11 5-7 7 7 7', 'M4 12h16'],
      arrow: ['M5 12h14', 'm13 6 6 6-6 6'],
      check: ['m5 12.5 4.5 4.5L19 7.5'],
      alert: ['M12 4.5 2.8 20h18.4Z', 'M12 10v4.5', 'M12 17.2v.3'],
      info: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z', 'M12 11v5.5', 'M12 8v.3'],
      book: ['M4 4.5h6a3 3 0 0 1 3 3V20a2.4 2.4 0 0 0-2.4-2.4H4Z', 'M20 4.5h-6a3 3 0 0 0-3 3V20a2.4 2.4 0 0 1 2.4-2.4H20Z'],
      grid: ['M4 4h6.5v6.5H4Z', 'M13.5 4H20v6.5h-6.5Z', 'M4 13.5h6.5V20H4Z', 'M13.5 13.5H20V20h-6.5Z'],
    }

    function ico (name, key, size) {
      const paths = ICO[name] || []
      const s = size === undefined ? 14 : size
      const props = {
        className: 'dsxpm-i',
        width: s,
        height: s,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      }
      if (key !== undefined && key !== null) props.key = key
      return el('svg', props, paths.map(function (item, i) {
        if (typeof item === 'string') return el('path', { key: 'p' + String(i), d: item })
        const p = { key: 'p' + String(i), d: item.d }
        if (item.fill !== undefined) p.fill = item.fill
        if (item.stroke !== undefined) p.stroke = item.stroke
        return el('path', p)
      }))
    }

    // Growth is expressed as a rate, never a total: history supports a 3-day window
    // on a young install and a 7-day one later, and ranking those totals against each
    // other would put the noisier window on top.
    function trendChip (trend, key) {
      if (!trend || trend.ready !== true || trend.downloads === 0) return null
      const per = Math.round(trend.downloads / Math.max(1, trend.days))
      if (per === 0) return null
      return el('span', {
        key: key,
        className: 'dsxpm-chip dsxpm-trend' + (per < 0 ? ' dsxpm-trend-down' : ''),
        title: '近 ' + String(trend.days) + ' 天：下载 ' + (trend.downloads >= 0 ? '+' : '') + fmt(trend.downloads) +
          '，星数 ' + (trend.stars >= 0 ? '+' : '') + fmt(trend.stars),
      }, [ico(per >= 0 ? 'up' : 'down', 'a', 11), fmt(Math.abs(per)) + '/天'])
    }

    // A flag is a question, not a verdict: it never hides the plugin, it only says
    // which numbers raised it and what to read before installing.
    function flagNotice (item) {
      const flags = Array.isArray(item.flags) ? item.flags : []
      const trend = item.trend
      if (flags.length === 0 || !trend || trend.ready !== true) return null
      const lines = []
      if (flags.indexOf('spike-both') >= 0) {
        lines.push('近 ' + String(trend.days) + ' 天星数 +' + fmt(trend.stars) + '、下载 +' + fmt(trend.downloads) + '，两者同时快速上涨。')
        lines.push('这不代表一定有问题，但曲线值得多看一眼：先读 README 与最近提交，再决定装不装。')
      } else if (flags.indexOf('stars-only') >= 0) {
        lines.push('近 ' + String(trend.days) + ' 天星数 +' + fmt(trend.stars) + '，下载量没有同步增长。')
        lines.push('关注度与安装量脱节是刷星的常见形状；也可能是刚被推荐、大家还在观望。')
      }
      if (lines.length === 0) return null
      return el('div', { key: 'flag', className: 'dsxpm-notice dsxpm-notice-warn', style: { marginTop: '10px' } }, [
        ico('alert', 'i'),
        el('div', { key: 'b' }, lines.map(function (line, i) { return el('div', { key: 'l' + String(i) }, [line]) })),
      ])
    }

    /* ── detail page ────────────────────────────────────────────────────── */

    function PluginDetail (props) {
      const item = props.item
      const [copied, setCopied] = React.useState(false)
      const cmd = installCommand(item)
      const desc = props.zh ? (item.zh || item.en || '（无简介）') : (item.en || item.zh || '(no description)')
      const spec = []

      if (item.stars) spec.push(el('span', { key: 'st', className: 'dsxpm-spec' }, [ico('star', 'i'), fmt(item.stars)]))
      if (item.downloads) spec.push(el('span', { key: 'dl', className: 'dsxpm-spec' }, [ico('download', 'i'), fmt(item.downloads)]))
      if (item.trend && item.trend.ready === true) {
        const per = Math.round(item.trend.downloads / Math.max(1, item.trend.days))
        spec.push(el('span', { key: 'tr', className: 'dsxpm-spec' + (per < 0 ? ' dsxpm-trend-down' : '') }, [
          '近 ' + String(item.trend.days) + ' 天 ' + (per >= 0 ? '+' : '') + fmt(per) + ' 下载/天',
        ]))
      }
      if (item.update) {
        spec.push(el('span', { key: 'up', className: 'dsxpm-spec dsxpm-spec-warn' }, [ico('alert', 'i'), '可更新 v' + textOf(item.version) + (item.installedVersion ? '（当前 v' + textOf(item.installedVersion) + '）' : '')]))
      } else if (item.version) {
        spec.push(el('span', { key: 'v', className: 'dsxpm-spec' }, ['v' + textOf(item.version)]))
      }
      if (item.added) spec.push(el('span', { key: 'ad', className: 'dsxpm-spec' }, ['收录 ' + textOf(item.added)]))
      if (item.owner) spec.push(el('span', { key: 'ow', className: 'dsxpm-spec' }, ['@' + textOf(item.owner)]))
      if (item.installed) spec.push(el('span', { key: 'in', className: 'dsxpm-spec dsxpm-spec-ok' }, [ico('check', 'i'), '已安装' + (item.installedAs && item.installedAs !== item.name ? '：' + textOf(item.installedAs) : '')]))

      const busy = props.busy === textOf(item.name)
      const busyKind = busy ? textOf(props.busyKind || '') : ''
      const removing = busyKind === 'remove'
      const job = props.job && props.job.spec === textOf(item.name) ? props.job : null
      const links = []
      const gh = repoOf(item.url)
      if (gh !== null) links.push(el('a', { key: 'gh', href: item.url, target: '_blank', rel: 'noreferrer' }, ['GitHub', ico('arrow', 'i', 12)]))
      if (item.page) links.push(el('a', { key: 'pg', href: item.page, target: '_blank', rel: 'noreferrer' }, ['原站详情页', ico('arrow', 'i', 12)]))
      if (item.npm) links.push(el('a', { key: 'npm', href: 'https://www.npmjs.com/package/' + textOf(item.npm), target: '_blank', rel: 'noreferrer' }, ['npm', ico('arrow', 'i', 12)]))

      const pkg = packageOf(item)
      const confirming = props.confirming === textOf(item.name)

      // The confirmation replaces the button in place: no dialog, no second window,
      // and the remove call only fires on the second click.
      function uninstallBar () {
        if (pkg === '') return null
        if (!confirming) {
          return el('button', {
            key: 'rm',
            type: 'button',
            className: 'dsxpm-btn dsxpm-btn-lg dsxpm-btn-danger',
            disabled: props.busy !== '' || props.reloading,
            title: '从当前 profile 卸载 ' + pkg,
            onClick: function () { props.onConfirming(textOf(item.name)) },
          }, ['卸载'])
        }
        return el('div', { key: 'rm-c', className: 'dsxpm-confirm' }, [
          el('div', { key: 't', className: 'dsxpm-confirm-text' }, ['从 profile 卸载 ', el('code', { key: 'c' }, [pkg]), '？']),
          el('div', { key: 'b', className: 'dsxpm-bar' }, [
            el('button', {
              key: 'yes',
              type: 'button',
              className: 'dsxpm-btn dsxpm-btn-danger' + (removing ? ' dsxpm-btn-busy-danger' : ''),
              disabled: props.busy !== '' || props.reloading,
              'aria-busy': removing ? 'true' : 'false',
              onClick: function () { props.onUninstall(item) },
            }, [removing ? '卸载中…' : '确认卸载']),
            el('button', {
              key: 'no',
              type: 'button',
              className: 'dsxpm-btn',
              disabled: props.busy !== '' || props.reloading,
              onClick: function () { props.onConfirming('') },
            }, ['取消']),
          ]),
        ])
      }

      const relItems = Array.isArray(props.related) ? props.related : []

      const installPanel = el('section', { key: 'install', className: 'dsxpm-panel dsxpm-panel-accent' }, [
        el('div', { key: 'h', className: 'dsxpm-panel-head' }, [
          el('h3', { key: 't' }, [ico('box', 'i'), '安装']),
          el('button', {
            key: 'copy',
            type: 'button',
            className: 'dsxpm-btn dsxpm-btn-sm',
            title: '复制安装命令',
            onClick: function () {
              copyText(cmd).then(function () {
                setCopied(true)
                setTimeout(function () { setCopied(false) }, 1600)
              })
            },
          }, [ico('copy', 'i', 12), copied ? '已复制' : '复制']),
        ]),
        el('div', { key: 'cmd', className: 'dsxpm-cmd' }, [el('code', { key: 'c' }, [cmd])]),
        el('div', { key: 'acts', className: 'dsxpm-stack' }, [
          el('button', {
            key: 'install',
            type: 'button',
            className: 'dsxpm-btn dsxpm-btn-lg dsxpm-btn-primary',
            disabled: props.busy !== '' || props.reloading,
            onClick: function () { props.onInstall(item) },
          }, [busy && !removing ? (busyKind === 'update' ? '更新中…' : '安装中…') : (item.update ? '更新到 v' + textOf(item.version) : item.installed ? '重新安装' : '安装到当前 profile')]),
          item.installed ? uninstallBar() : null,
        ].filter(Boolean)),
        el('p', { key: 'hint', className: 'dsxpm-hint' }, ['装到当前 profile；装完需要「重载 profile」让插件生效，没有 HMR 时仍需重启 DSH。']),
        job !== null ? el('div', { key: 'job', className: 'dsxpm-job', style: { marginTop: '12px' } }, [
          el('div', { key: 'ico', className: 'dsxpm-job-ico' + (Number(job.failed) > 0 ? ' dsxpm-job-ico-warn' : '') }, [ico(Number(job.failed) > 0 ? 'alert' : 'check', 'i', 14)]),
          el('div', { key: 'body', className: 'dsxpm-detail-main' }, [
            el('div', { key: 't', className: 'dsxpm-job-title' }, [(job.kind || '安装') + '完成（' + String(job.seconds) + ' 秒）']),
            job.log ? el('div', { key: 'l', className: 'dsxpm-log' }, [String(job.log)]) : null,
          ]),
        ]) : null,
      ])

      return el('div', { className: 'dsxpm-detail' }, [
        el('div', { key: 'top', className: 'dsxpm-detail-top', 'data-window-drag': true }, [
          el('button', { key: 'back', type: 'button', className: 'dsxpm-back', onClick: function () { props.onBack('') } }, [ico('back', 'i'), '返回插件市场']),
          el('nav', { key: 'crumbs', className: 'dsxpm-crumbs' }, [
            el('button', { key: 'all', type: 'button', onClick: function () { props.onBack('') } }, ['全部插件']),
            el('span', { key: 's1', className: 'sep' }, ['/']),
            el('button', { key: 'cat', type: 'button', onClick: function () { props.onBack(textOf(item.category)) } }, [textOf(props.catLabel || item.category || '未分类')]),
            el('span', { key: 's2', className: 'sep' }, ['/']),
            el('span', { key: 'here', className: 'here' }, [textOf(item.name)]),
          ]),
          el('span', { key: 'sp', className: 'dsxpm-spacer' }),
        ]),
        el('div', { key: 'hero', className: 'dsxpm-hero' }, [
          el('p', { key: 'k', className: 'dsxpm-kicker' }, [ico('grid', 'i', 12), textOf(props.catLabel || item.category || '未分类')]),
          el('h2', { key: 'h', className: 'dsxpm-h1' }, [textOf(item.name)]),
          el('div', { key: 's', className: 'dsxpm-specs' }, spec),
          el('p', { key: 'd', className: 'dsxpm-lede' }, [desc]),
          flagNotice(item),
        ]),
        el('div', { key: 'grid', className: 'dsxpm-detail-grid' }, [
          el('div', { key: 'main', className: 'dsxpm-detail-main' }, [
            el(ReadmePanel, { key: 'readme', item: item, onOpenViewer: props.onOpenViewer }),
          ]),
          el('div', { key: 'aside', className: 'dsxpm-aside' }, [
            installPanel,
            el('section', { key: 'links', className: 'dsxpm-panel' }, [
              el('h3', { key: 'h' }, [ico('link', 'i'), '链接']),
              el('div', { key: 'l', className: 'dsxpm-links' }, links.length > 0
                ? links
                : [el('span', { key: 'none', className: 'dsxpm-meta' }, ['没有可用的链接。'])]),
            ]),
            relItems.length > 0 ? el('section', { key: 'related', className: 'dsxpm-panel' }, [
              el('h3', { key: 'h' }, [ico('layers', 'i'), '同分类插件']),
              el('ul', { key: 'ul', className: 'dsxpm-rel' }, relItems.map(function (r, idx) {
                return el('li', {
                  key: textOf(r.name) + '#' + String(idx),
                  tabIndex: 0,
                  role: 'button',
                  onClick: function () { props.onOpen(r) },
                  onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onOpen(r) } },
                }, [
                  el('span', { key: 'nm', className: 'nm' }, [textOf(r.name)]),
                  el('span', { key: 'ds', className: 'ds' }, [String(props.zh ? (r.zh || r.en || '') : (r.en || r.zh || ''))]),
                  el('span', { key: 'st', className: 'st' }, ['★ ' + fmt(r.stars)]),
                ])
              })),
              el('div', { key: 'more', className: 'dsxpm-more' }, [
                el('button', { key: 'b', type: 'button', className: 'dsxpm-back', onClick: function () { props.onBack(textOf(item.category)) } }, ['查看该分类全部', ico('arrow', 'i', 12)]),
              ]),
            ]) : null,
          ]),
        ]),
      ])
    }

    /* ── list page ──────────────────────────────────────────────────────── */

    // The three catalog ranges are tabs inside one sidebar page.
    function MarketPage () {
      const [tab, setTab] = React.useState('all')
      const installedMode = tab === 'installed'
      const updatableMode = tab === 'updatable'
      // Every tab but the first pins the range it shows; writing `only` here is what
      // makes the query effect below fire with the new value.
      const tabOnly = installedMode ? 'installed' : updatableMode ? 'updatable' : 'all'
      const [list, setList] = React.useState([])
      const [cats, setCats] = React.useState([])
      const [loading, setLoading] = React.useState(false)
      const [more, setMore] = React.useState(false)
      const [error, setError] = React.useState('')
      const [detail, setDetail] = React.useState('')
      const [meta, setMeta] = React.useState('')
      const [srcNote, setSrcNote] = React.useState('')
      // A routine cloud revalidation is normal operation; only a fallback (mirror,
      // npm snapshot, stale local copy) is worth a warning tone.
      const [srcWarn, setSrcWarn] = React.useState(false)
      const [saveAge, setSaveAge] = React.useState('')
      const [search, setSearch] = React.useState('')
      const [appliedSearch, setAppliedSearch] = React.useState('')
      const [category, setCategory] = React.useState('')
      const [sort, setSort] = React.useState('stars')
      const [only, setOnly] = React.useState('all')
      const [zh, setZh] = React.useState(true)
      const [total, setTotal] = React.useState(0)
      const [installedTotal, setInstalledTotal] = React.useState(0)
      const [updatableTotal, setUpdatableTotal] = React.useState(0)
      const [unknownTotal, setUnknownTotal] = React.useState(0)
      const [adv, setAdv] = React.useState(false)
      const [busy, setBusy] = React.useState('')
      // `busy` alone cannot say WHAT is running, so every control used to fall back
      // to the install label. The kind rides beside the name instead.
      const [busyKind, setBusyKind] = React.useState('')
      const [bulk, setBulk] = React.useState(null)
      const [confirming, setConfirming] = React.useState('')
      const [job, setJob] = React.useState(null)
      const [reloading, setReloading] = React.useState(false)
      const [reloadNote, setReloadNote] = React.useState('')
      // '' | 'install' | 'remove' | 'reload' — what the HOST reports it is busy with.
      // `busy` only covers operations this page started; this covers the rest.
      const [hostBusy, setHostBusy] = React.useState('')
      const [openItem, setOpenItem] = React.useState(null)
      const [viewer, setViewer] = React.useState(null)

      // Latest filter values, read by reference. The dynamic-plugin form of this UI
      // had to hand-roll this because reads went through a stale render closure and
      // two in-flight requests could resolve out of order; with real React hooks a
      // ref is the idiomatic answer to the same two hazards.
      const latest = React.useRef({ category: '', q: '', sort: 'stars', only: 'all', seq: 0 })

      // A stale cache makes the host kick off a background cloud check, and nothing
      // tells this page when it lands. These hold the follow-up: how many times we
      // have looked, the check time we started from, and the pending timer.
      const recheck = React.useRef({ timer: null, tries: 0, loaded: 0 })
      const searchTimer = React.useRef(null)

      // Switching tabs changes the effective range. Writing `only` here is what makes
      // the query effect below fire with the new value.
      function switchTab (next) {
        if (next === tab) return
        setTab(next)
        setOpenItem(null)
        const nextOnly = next === 'installed' ? 'installed' : next === 'updatable' ? 'updatable' : 'all'
        latest.current.only = nextOnly
        setOnly(nextOnly)
      }

      function setFilter (patch) {
        if (patch.category !== undefined) { latest.current.category = patch.category; setCategory(patch.category) }
        if (patch.q !== undefined) {
          // A pending keystroke timer must not land after this value and undo it
          // (清除筛选, a preset query, Enter — all of them go through here).
          if (searchTimer.current !== null) { clearTimeout(searchTimer.current); searchTimer.current = null }
          latest.current.q = patch.q.trim(); setSearch(patch.q); setAppliedSearch(patch.q.trim())
        }
        if (patch.sort !== undefined) { latest.current.sort = patch.sort; setSort(patch.sort) }
        if (patch.only !== undefined) { latest.current.only = patch.only; setOnly(patch.only) }
      }

      function stopRecheck () {
        const st = recheck.current
        if (st.timer !== null) { clearTimeout(st.timer); st.timer = null }
        st.tries = 0
      }

      // Look again a few times after the host starts a background check, then give up
      // quietly: a tab switch or a manual refresh picks up whatever it produced.
      function followCheck () {
        const st = recheck.current
        if (st.timer !== null) return
        // A 304 revalidation lands in about a second, so look early once and then
        // settle into a slow poll for the case that actually has to download.
        const wait = st.tries === 0 ? 5000 : 20000
        st.timer = setTimeout(function () {
          st.timer = null
          st.tries += 1
          if (st.tries > 12) { st.tries = 0; return }
          // Re-reading page 0 would throw away pages the reader already scrolled to.
          // Stop quietly instead; a tab switch or a manual refresh still picks it up.
          if (st.loaded > PAGE) { st.tries = 0; return }
          query(0, false, false, true)
        }, wait)
      }

      // `silent` re-reads the same page without touching the loading state, so a
      // background follow-up cannot make the toolbar flash "获取中…".
      const query = React.useCallback(function (offset, append, bypass, silent) {
        const cur = latest.current
        cur.seq += 1
        const myId = cur.seq
        const requestedOnly = cur.only
        if (append) setMore(true)
        else if (silent !== true) setLoading(true)
        setError('')
        setDetail('')
        getList({
          category: cur.category,
          q: String(cur.q).trim(),
          sort: cur.sort,
          only: requestedOnly,
          offset,
          bypass: bypass === true,
        }).then(function (res) {
          // Only the newest request may write state.
          if (myId !== latest.current.seq) return
          setLoading(false)
          setMore(false)
          if (res && res.ok === true && res.payload) {
            const p = res.payload
            const items = p.items || []
            // Functional update: keeps this callback free of a `list` dependency, so
            // it never reads a stale page.
            if (append) setList(function (prev) { return prev.concat(items) })
            else setList(items)
            recheck.current.loaded = append ? recheck.current.loaded + items.length : items.length
            setCats(p.categories || [])
            setTotal(p.matched === undefined ? items.length : p.matched)
            setInstalledTotal(p.installedTotal === undefined ? 0 : p.installedTotal)
            setUpdatableTotal(p.updatableTotal === undefined ? 0 : p.updatableTotal)
            setUnknownTotal(p.unknownTotal === undefined ? 0 : p.unknownTotal)
            const checked = p.catalogCheckedAt || p.fetchedAt
            const every = Number(p.catalogRevalidateMs) > 0
              ? Math.max(1, Math.round(Number(p.catalogRevalidateMs) / 60000)) + ' 分钟'
              : '15 分钟'
            setSaveAge(checked
              ? ('云端目录校验于 ' + age(checked) + '（每 ' + every + '与云端比对一次，未变化不重复下载）')
              : '')
            setMeta(requestedOnly === 'installed'
              ? ('已安装 ' + String(p.installedTotal === undefined ? 0 : p.installedTotal) + ' 个（目录共 ' + String(p.total) + ' 个）')
              : requestedOnly === 'updatable'
                // This tab exists to answer one question, so the line answers only
                // that one: the count. Installed/catalog totals belong to the other
                // tabs and only made 「可更新 0」 look like it needed verification.
                ? ('可更新 ' + String(p.updatableTotal === undefined ? 0 : p.updatableTotal))
                : ('目录 ' + String(p.total) + ' 个' + (p.catalogUpdated ? '（数据 ' + String(p.catalogUpdated) + '）' : '')))
            setSrcNote(p.note
              ? String(p.note)
              : (p.source === 'mirror' ? '官方域名不可达，已走镜像通道'
                : p.source === 'npm' ? '官方站点暂不可达，已使用 npm 云快照'
                  : p.source === 'cdn' ? '官方站点暂不可达，已使用 CDN 云副本' : ''))
            setSrcWarn(p.catalogRevalidating === true
              ? false
              : (p.source === 'mirror' || p.source === 'npm' || p.source === 'cdn' || p.source === 'local'))
            if (p.catalogRevalidating === true) {
              followCheck()
            } else {
              stopRecheck()
            }
          } else {
            if (!append) setList([])
            setError(res && res.message ? String(res.message) : '获取目录失败')
            setDetail(res && res.detail ? String(res.detail) : '')
            if (!append) { setMeta(''); setSrcNote(''); setSrcWarn(false); setSaveAge('') }
          }
        }, function (e) {
          if (myId !== latest.current.seq) return
          setLoading(false)
          setMore(false)
          setError('请求 Host 失败：' + String((e && e.message) || e))
        })
      }, [])

      // Filters are applied on the host, so every change must re-query immediately
      // with the new values rather than wait for a later render.
      //
      // This effect also covers the MOUNT. A separate `useEffect(…, [])` alongside it
      // fired on the first render too, issuing the identical request a second time —
      // two host round trips per page open, and nothing to show for the first one.
      React.useEffect(function () { query(0, false, false) }, [category, sort, only, appliedSearch])

      // Leaving the page must not leave a timer polling a route nobody is looking at.
      React.useEffect(function () {
        return function () {
          const st = recheck.current
          if (st.timer !== null) { clearTimeout(st.timer); st.timer = null }
          if (searchTimer.current !== null) { clearTimeout(searchTimer.current); searchTimer.current = null }
        }
      }, [])

      // The Host serializes installs, removals and profile reloads. A second window —
      // or this page after a refresh in the middle of an install — has no local `busy`
      // to go by, so ask the Host and keep 「重载 profile」 greyed while it works; clicking
      // it then would only land on the Host's 409.
      React.useEffect(function () {
        let alive = true
        let timer = null
        function read () {
          timer = null
          fetch(API_BUSY, { headers: { accept: 'application/json' }, cache: 'no-store' })
            .then(function (res) { return res.ok ? res.json() : null })
            .then(function (body) {
              if (!alive) return
              const next = body && body.ok === true
                ? (body.reloading === true ? 'reload' : body.installing === true ? 'install' : body.removing === true ? 'remove' : '')
                : ''
              setHostBusy(function (prev) { return prev === next ? prev : next })
            })
            .catch(function () { /* a failed probe leaves the last known state alone */ })
            .then(function () { if (alive) timer = setTimeout(read, 3000) })
        }
        read()
        return function () {
          alive = false
          if (timer !== null) { clearTimeout(timer); timer = null }
        }
      }, [])

      // Keep an open detail page in sync with what the host just reported (the
      // install may have flipped `installed` / `update` on the matching row).
      React.useEffect(function () {
        if (openItem === null) return
        for (let i = 0; i < list.length; i++) {
          if (textOf(list[i].name) === textOf(openItem.name)) {
            if (list[i] !== openItem) setOpenItem(list[i])
            return
          }
        }
      }, [list, openItem])

      // Typing is the search: the host matches on the catalog it already holds and
      // answers in a few milliseconds, so there is no reason to make the reader press
      // Enter. The debounce keeps a fast typist from firing a request per keystroke.
      function searchSoon (value) {
        if (searchTimer.current !== null) clearTimeout(searchTimer.current)
        const settled = textOf(value).trim()
        const wait = settled === '' ? 0 : 200
        searchTimer.current = setTimeout(function () {
          searchTimer.current = null
          setFilter({ q: value })
        }, wait)
      }

      function submitSearch () {
        if (searchTimer.current !== null) { clearTimeout(searchTimer.current); searchTimer.current = null }
        setFilter({ q: search })
        // Changed keywords are queried by the effect; submitting the same keyword
        // still explicitly refreshes its first page.
        if (search.trim() === appliedSearch) query(0, false, false)
      }

      function install (item) {
        const spec = String(item.name || '')
        setBusy(spec)
        setBusyKind(item.update === true ? 'update' : 'install')
        setJob(null)
        setError('')
        setDetail('')
        postInstall(String(item.install || ''), spec, String(item.version || ''), item.update === true).then(function (res) {
          setBusy('')
          setBusyKind('')
          if (res && res.ok === true) {
            setJob({ spec: spec, kind: item.update ? '更新' : '安装', seconds: res.seconds, log: res.log || '' })
            query(0, false, false)
            autoReload(item.update === true ? '更新' : '安装')
          } else {
            setError(res && res.message ? String(res.message) : '安装失败')
            setDetail(res && res.log ? String(res.log) : '')
          }
        }, function (e) {
          setBusy('')
          setBusyKind('')
          setError('请求 Host 失败：' + String((e && e.message) || e))
        })
      }

      // Removal. Two clicks, not a window.confirm(): the confirmation lives on the
      // control that triggered it, so it is visible where the user is looking and
      // disappears on its own when they click elsewhere.
      function uninstall (item) {
        const name = packageOf(item)
        if (name === '') return
        const spec = String(item.name || '')
        setBusy(spec)
        setBusyKind('remove')
        // The confirmation stays up for the duration: dropping it here is what made the
        // card fall back to its install button and read "安装中…".
        setJob(null)
        setError('')
        setDetail('')
        postUninstall(name).then(function (res) {
          setBusy('')
          setBusyKind('')
          setConfirming('')
          if (res && res.ok === true) {
            const parts = [res.alreadyGone === true ? '这个插件本来就不在 profile 里。' : '已从当前 profile 卸载 ' + name + '。']
            if (res.self === true) parts.push('卸载的正是插件市场本身，本次操作后它将不再出现。')
            parts.push('已自动重载 profile 并刷新页面。')
            setJob({ spec: spec, kind: '卸载', seconds: res.seconds, log: parts.join(''), after: '卸载' })
            autoReload('卸载 ' + name)
            // The open detail page outlives the row it came from once the host stops
            // listing that plugin as installed, so the effect below never finds it and
            // the page would keep offering "卸载" for something already gone.
            setOpenItem(function (prev) {
              if (prev === null || textOf(prev.name) !== spec) return prev
              return Object.assign({}, prev, { installed: false, update: false, installedAs: '' })
            })
            query(0, false, false)
          } else {
            setError(res && res.message ? String(res.message) : '卸载失败')
            setDetail(res && res.log ? String(res.log) : '')
            query(0, false, false)
          }
        }, function (e) {
          setBusy('')
          setBusyKind('')
          setConfirming('')
          setError('请求 Host 失败：' + String((e && e.message) || e))
        })
      }

      // One-click update. The host already knows which installed plugins are behind,
      // so the button walks that set page by page and installs each one through the
      // same endpoint a single card uses — sequentially, because two pnpm runs writing
      // the same profile at once would fight over the lock and the manifest.
      async function collectUpdatable () {
        const out = []
        let offset = 0
        for (let guard = 0; guard < 200; guard++) {
          const res = await getList({ category: '', q: '', sort: 'name', only: 'updatable', offset: offset })
          if (!res || res.ok !== true || !res.payload) break
          const items = res.payload.items || []
          for (let i = 0; i < items.length; i++) if (items[i].update === true) out.push(items[i])
          const matched = res.payload.matched === undefined ? out.length : Number(res.payload.matched)
          if (items.length < PAGE || out.length >= matched) break
          offset += items.length
        }
        return out
      }

      async function updateAll () {
        if (bulk !== null || busy !== '' || reloading) return
        const started = Date.now()
        setBulk({ total: 0, done: 0, ok: 0, current: '', phase: 'collect' })
        setError('')
        setDetail('')
        setJob(null)
        setReloadNote('')
        const targets = await collectUpdatable()
        if (targets.length === 0) {
          setBulk(null)
          setJob({ spec: '全部可更新插件', kind: '更新', seconds: 0, log: '当前没有可更新的插件。' })
          query(0, false, false)
          return
        }
        const failed = []
        let ok = 0
        for (let i = 0; i < targets.length; i++) {
          const item = targets[i]
          const name = String(item.name || '')
          const update = { total: targets.length, done: i, ok: ok, current: name, phase: 'run' }
          setBulk(update)
          setBusy(name)
          setBusyKind('update')
          let res = null
          if (!item.install) res = { ok: false, message: '目录里没有这个插件的安装命令' }
          else {
            try { res = await postInstall(String(item.install), name, String(item.version || ''), true) }
            catch (e) { res = { ok: false, message: '请求 Host 失败：' + String((e && e.message) || e) } }
          }
          if (res && res.ok === true) ok += 1
          else failed.push(String(name) + '：' + String((res && res.message) || '未知错误'))
          setBulk({ total: targets.length, done: i + 1, ok: ok, current: name, phase: 'run' })
        }
        setBusy('')
        setBusyKind('')
        setBulk(null)
        const seconds = Math.max(1, Math.round((Date.now() - started) / 1000))
        setJob({
          spec: '可更新插件 ' + String(ok) + '/' + String(targets.length),
          kind: '批量更新',
          seconds: seconds,
          failed: failed.length,
          log: failed.length === 0 ? '' : failed.join('\n'),
        })
        if (failed.length === 0) autoReload('更新 ' + String(ok) + ' 个插件')
        // The list refresh below clears `error` and `detail`, so anything about the
        // per-plugin failures has to live in the job card instead of a banner.
        query(0, false, false)
      }

      // A finished install/update/uninstall only lands in the profile manifest; the
      // host keeps serving the module graph it composed at boot until it reloads, so
      // do that here instead of leaving a button for the reader to remember. The page
      // reload that follows is what makes the freshly composed bundles visible.
      function autoReload (what) {
        setReloading(true)
        setReloadNote('已' + what + '，正在重载 profile…')
        return postReload().then(function (res) {
          setReloading(false)
          if (!res || res.ok !== true) {
            setReloadNote('已' + what + '；自动重载失败，请点「重载 profile」手动重载。')
            return
          }
          const pending = Array.isArray(res.pending) ? res.pending.length : 0
          query(0, false, false)
          if (res.restartReason || pending > 0) {
            setReloadNote('已' + what + '，profile 已重载，但有 ' + (pending > 0 ? String(pending) + ' 个模块' : '部分模块') + '需要重启 DSH 才能生效。')
            return
          }
          setReloadNote('已' + what + '，profile 已重载，正在刷新页面…')
          setTimeout(function () {
            try { window.location.reload() } catch (e) { /* keep the note if the shell has no location */ }
          }, 900)
        }, function () {
          setReloading(false)
          setReloadNote('已' + what + '；自动重载失败，请点「重载 profile」手动重载。')
        })
      }

      function reloadProfile () {
        // The button is disabled in these states, but a queued click can still land here
        // between renders; the Host answers 409 for both, so do not ask.
        if (reloading || hostBusy !== '') return
        setReloading(true)
        setError('')
        setDetail('')
        setReloadNote('')
        postReload().then(function (res) {
          setReloading(false)
          if (!res || res.ok !== true) {
            setError(res && res.message ? String(res.message) : '重载 profile 失败')
            if (res && res.detail) setDetail(String(res.detail))
            return
          }
          const pending = Array.isArray(res.pending) ? res.pending.length : 0
          if (res.restartReason || pending > 0) {
            setReloadNote('profile 配置已重载，但有 ' + (pending > 0 ? String(pending) + ' 个模块' : '部分模块') + '需要重启 DSH 才能生效。')
            query(0, false, false)
            return
          }
          setReloadNote('profile 已重载，正在刷新页面…')
          setTimeout(function () {
            try { window.location.reload() } catch (e) { /* keep the note if the shell has no location */ }
          }, 800)
        }, function (e) {
          setReloading(false)
          setError('请求 Host 失败：' + String((e && e.message) || e))
        })
      }

      function resetFilters () {
        // `only` is pinned by whichever tab is open, so clearing the other filters
        // must not switch the range back to "all".
        setFilter({ q: '', category: '', sort: 'stars', only: tabOnly })
      }

      function openDetail (item) {
        setOpenItem(item)
        scrollTop()
      }

      function closeDetail (catId) {
        setOpenItem(null)
        if (typeof catId === 'string' && catId !== '' && tabOnly === 'all') setFilter({ category: catId })
        scrollTop()
      }

      const filtersActive = search.trim() !== '' || appliedSearch !== '' || category !== '' || (tabOnly === 'all' && only !== 'all')
      const catLabels = {}
      for (const c of cats) catLabels[c.id] = c.zh || c.en || c.id

      // ── detail route: one plugin, full page ──
      if (openItem !== null) {
        const relates = list
          .filter(function (x) { return x.category === openItem.category && textOf(x.name) !== textOf(openItem.name) })
          .slice()
          .sort(function (a, b) { return (Number(b.stars) || 0) - (Number(a.stars) || 0) })
          .slice(0, 6)
        return el('div', { className: 'dsxpm-root' }, [
          el(PluginDetail, {
            key: 'detail',
            item: openItem,
            catLabel: catLabels[openItem.category] || openItem.category,
            zh: zh,
            busy: busy,
            busyKind: busyKind,
            job: job,
            reloading: reloading,
            related: relates,
            onBack: closeDetail,
            onOpen: openDetail,
            onInstall: install,
            onUninstall: uninstall,
            confirming: confirming,
            onConfirming: setConfirming,
            onOpenViewer: setViewer,
          }),
          viewer !== null
            ? el(MarkdownViewer, { key: 'viewer', doc: viewer, onClose: function () { setViewer(null) } })
            : null,
        ])
      }

      // ── page header ──
      const header = el('header', { key: 'head', className: 'dsxpm-head' }, [
        el('div', { key: 'text', className: 'dsxpm-head-text' }, [
          el('h1', { key: 'h', className: 'dsxpm-title', 'data-window-drag': true }, [
            'DSH 插件市场',
            el('span', { key: 'v', className: 'dsxpm-ver', title: '当前加载的前端包版本' }, [BUILD_TAG]),
          ]),
          el('p', { key: 'p', className: 'dsxpm-subtitle' }, ['浏览目录、查看 README、安装与更新插件。点任意卡片进入详情页。']),
        ]),
        el('div', { key: 'acts', className: 'dsxpm-head-actions' }, [
          el('button', {
            key: 'r',
            type: 'button',
            className: 'dsxpm-btn',
            disabled: loading,
            title: '跳过缓存，直接向云端要一份目录',
            onClick: function () { query(0, false, true) },
          }, [ico('refresh', 'i', 14), loading ? '获取中…' : '云端刷新']),
          el('button', {
            key: 'reload',
            type: 'button',
            className: 'dsxpm-btn',
            disabled: reloading || busy !== '' || hostBusy !== '',
            title: hostBusy === 'install'
              ? '正在安装插件，完成后再重载 profile'
              : hostBusy === 'remove'
                ? '正在卸载插件，完成后再重载 profile'
                : hostBusy === 'reload'
                  ? '已有一次 profile 重载在进行中'
                  : '重新组合当前 profile，让刚安装或卸载的插件生效',
            onClick: reloadProfile,
          }, [
            ico('reload', 'i', 14),
            reloading || hostBusy === 'reload'
              ? '重载中…'
              : hostBusy === 'install'
                ? '安装中…'
                : hostBusy === 'remove'
                  ? '卸载中…'
                  : '重载 profile',
          ]),
          el('button', {
            key: 'z',
            type: 'button',
            className: 'dsxpm-btn dsxpm-btn-ghost',
            title: '切换简介语言',
            onClick: function () { setZh(!zh) },
          }, [ico('globe', 'i'), zh ? '中文' : 'EN']),
          el('button', {
            key: 'a',
            type: 'button',
            className: 'dsxpm-btn dsxpm-btn-ghost' + (adv ? ' dsxpm-btn-on' : ''),
            title: '目录来源设置',
            onClick: function () { setAdv(!adv) },
          }, [ico('settings', 'i'), '设置']),
        ]),
      ])

      // In-page tabs. Each count rides on its label so the tab itself says how many
      // there are, without opening it.
      const tabBar = el('div', { key: 'tabs', className: 'dsxpm-tabs', role: 'tablist' }, [
        el('button', {
          key: 't-all',
          type: 'button',
          role: 'tab',
          'aria-selected': tab === 'all' ? 'true' : 'false',
          className: 'dsxpm-tab' + (tab === 'all' ? ' dsxpm-tab-on' : ''),
          onClick: function () { switchTab('all') },
        }, [ico('grid', 'i', 12), '全部插件']),
        el('button', {
          key: 't-installed',
          type: 'button',
          role: 'tab',
          'aria-selected': installedMode ? 'true' : 'false',
          className: 'dsxpm-tab' + (installedMode ? ' dsxpm-tab-on' : ''),
          onClick: function () { switchTab('installed') },
        }, [ico('check', 'i', 12), '已安装', el('span', { key: 'n', className: 'dsxpm-tab-n' }, [String(installedTotal)])]),
        el('button', {
          key: 't-updatable',
          type: 'button',
          role: 'tab',
          'aria-selected': updatableMode ? 'true' : 'false',
          className: 'dsxpm-tab' + (updatableMode ? ' dsxpm-tab-on' : ''),
          onClick: function () { switchTab('updatable') },
        }, [ico('download', 'i', 12), '可更新', el('span', { key: 'n', className: 'dsxpm-tab-n' }, [String(updatableTotal)])]),
      ])

      const catOpts = [el('option', { key: 'all', value: '' }, ['全部分类'])]
      cats.forEach(function (c) { catOpts.push(el('option', { key: c.id, value: c.id }, [String(c.zh || c.id) + '（' + String(c.count) + '）'])) })

      const filterRow = [
        el('select', { key: 'c', className: 'dsxpm-select', value: category, onChange: function (e) { setFilter({ category: e.target.value }) }, title: '按分类筛选' }, catOpts),
        el('select', { key: 's', className: 'dsxpm-select', value: sort, onChange: function (e) { setFilter({ sort: e.target.value }) }, title: '排序方式' }, [
          el('option', { key: 'st', value: 'stars' }, ['按 Star']),
          el('option', { key: 'dl', value: 'downloads' }, ['按下载量']),
          el('option', { key: 'tr', value: 'trend' }, ['按趋势（近期增速）']),
          el('option', { key: 'nm', value: 'name' }, ['按名称']),
          el('option', { key: 'ad', value: 'added' }, ['按收录时间']),
        ]),
      ]
      // The installed and updatable tabs are already scoped, so the range selector
      // would be a no-op there; showing it would only invite confusion.
      if (tabOnly === 'all') {
        filterRow.push(el('select', { key: 'o', className: 'dsxpm-select', value: only, onChange: function (e) { setFilter({ only: e.target.value }) }, title: '按安装状态筛选' }, [
          el('option', { key: 'a', value: 'all' }, ['全部状态']),
          el('option', { key: 'i', value: 'installed' }, ['仅已安装']),
          el('option', { key: 'n', value: 'notinstalled' }, ['仅未安装']),
        ]))
      }
      if (filtersActive) {
        filterRow.push(el('button', { key: 'cl', type: 'button', className: 'dsxpm-btn dsxpm-btn-ghost dsxpm-btn-sm', disabled: loading, onClick: resetFilters }, ['清除筛选']))
      }

      const toolbar = el('div', { key: 'toolbar', className: 'dsxpm-toolbar' }, [
        el('div', { key: 'r1', className: 'dsxpm-toolbar-row' }, [
          tabBar,
          el('span', { key: 'sp', className: 'dsxpm-spacer' }),
          el('div', { key: 'search', className: 'dsxpm-search' }, [
            ico('search', 'i', 13),
            el('input', {
              key: 'q',
              className: 'dsxpm-input',
              placeholder: '搜索插件名或简介…',
              value: search,
              onChange: function (e) { const v = e.target.value; setSearch(v); searchSoon(v) },
              onKeyDown: function (e) { if (e.key === 'Enter') submitSearch() },
            }),
          ]),
          el('button', { key: 'go', type: 'button', className: 'dsxpm-btn', disabled: loading, onClick: submitSearch }, ['搜索']),
        ]),
        el('div', { key: 'r2', className: 'dsxpm-toolbar-row' }, filterRow),
      ])

      // ── state line ──
      const statsItems = []
      if (meta !== '') statsItems.push(el('span', { key: 'm', className: 'dsxpm-stat' }, [ico('layers', 'i', 12), meta]))
      // 可更新 answers exactly one question, so it shows exactly one number; the
      // catalog-freshness line belongs to the browsing tabs.
      if (saveAge !== '' && !updatableMode) statsItems.push(el('span', { key: 'age', className: 'dsxpm-stat' }, [ico('refresh', 'i', 12), saveAge]))

      const kids = []
      kids.push(header)
      kids.push(toolbar)
      if (adv) {
        kids.push(el('div', { key: 'adv', className: 'dsxpm-notice dsxpm-notice-info' }, [
          ico('info', 'i'),
          el('div', { key: 't' }, [
            el('div', { key: 'l' }, ['目录来源：' + SRC_URL + '（本地缓存，按间隔与云端比对，未变化不重复下载）']),
            el('div', { key: 'a', style: { marginTop: '6px' } }, [
              el('a', { key: 'g', className: 'dsxpm-link', href: LIST_URL, target: '_blank', rel: 'noreferrer', style: { color: 'var(--dsw-alias-brand-primary)', textDecoration: 'none' } }, ['awesome-dsh-plugin 目录', ico('external', 'x', 11)]),
            ]),
          ]),
        ]))
      }
      if (statsItems.length > 0) kids.push(el('div', { key: 'stats', className: 'dsxpm-stats' }, statsItems))
      // Sorted by trend with no history yet: say so once, otherwise an order that is
      // identical to 按下载量 looks like a broken switch rather than a cold start.
      if (sort === 'trend' && list.length > 0 && !list.some(function (it) { return it.trend && it.trend.ready === true })) {
        kids.push(el('div', { key: 'trendcold', className: 'dsxpm-notice dsxpm-notice-info' }, [
          ico('info', 'i'),
          el('span', { key: 't' }, ['趋势基线还在积累：本次打开已记下快照，至少隔一天再来才有环比；这期间先按下载量排序。']),
        ]))
      }
      // State the blind spot rather than hiding it: a plugin the catalog carries no
      // version for — or has never heard of at all — cannot be judged either way, so
      // an empty list here must not be read as "everything is current". It sits with
      // 已安装, where those plugins are listed, not under 可更新 where it read as noise
      // about a list that deliberately excludes them.
      if (installedMode && unknownTotal > 0) {
        kids.push(el('div', { key: 'unk', className: 'dsxpm-notice dsxpm-notice-info' }, [
          ico('info', 'i'),
          el('span', { key: 't' }, [String(unknownTotal) + ' 个已安装插件无法判断版本（目录里没有版本信息，或没有收录）']),
        ]))
      }
      if (srcNote !== '') {
        kids.push(el('div', { key: 'src', className: 'dsxpm-notice dsxpm-notice-' + (srcWarn ? 'warn' : 'info') }, [
          ico(srcWarn ? 'alert' : 'info', 'i'),
          el('span', { key: 't' }, [srcNote]),
        ]))
      }
      if (reloadNote !== '') {
        kids.push(el('div', { key: 'reload-note', className: 'dsxpm-notice dsxpm-notice-ok' }, [ico('check', 'i'), el('span', { key: 't' }, [reloadNote])]))
      }
      if (error !== '') {
        kids.push(el('div', { key: 'err', className: 'dsxpm-notice dsxpm-notice-error' }, [ico('alert', 'i'), el('span', { key: 't' }, [error])]))
      }
      if (detail !== '') kids.push(el('div', { key: 'det', className: 'dsxpm-log' }, [detail]))

      if (job !== null) {
        const bad = Number(job.failed) > 0
        const box = []
        box.push(el('div', { key: 't', className: 'dsxpm-job-title' }, [(job.kind || '安装') + '完成：' + job.spec + '（' + String(job.seconds) + ' 秒）']))
        if (bad) {
          box.push(el('div', { key: 'f', className: 'dsxpm-meta', style: { color: 'var(--dsw-alias-state-error-primary)', marginTop: '4px' } }, [String(Number(job.failed)) + ' 个插件更新失败，失败原因见下方日志；成功的部分已经装好。']))
        }
        box.push(el('div', { key: 'n', className: 'dsxpm-meta', style: { marginTop: '4px' } }, [job.kind === '卸载'
          ? '已从 profile 移除，并自动重载；若提示需要重启 DSH，重启后才会完全生效。'
          : '已自动重载 profile；若提示需要重启 DSH，重启后才会完全生效。']))
        if (job.log) box.push(el('div', { key: 'l', className: 'dsxpm-log' }, [String(job.log)]))
        kids.push(el('div', { key: 'job', className: 'dsxpm-job' }, [
          el('div', { key: 'ico', className: 'dsxpm-job-ico' + (bad ? ' dsxpm-job-ico-warn' : '') }, [ico(bad ? 'alert' : 'check', 'i', 14)]),
          el('div', { key: 'body', style: { flex: 1, minWidth: 0 } }, box),
        ]))
      }

      if (updatableMode && (updatableTotal > 0 || bulk !== null)) {
        const running = bulk !== null
        const totalCount = running ? Number(bulk.total) : updatableTotal
        const done = running ? Number(bulk.done) : 0
        const pct = totalCount > 0 ? Math.round(done / totalCount * 100) : 0
        const title = running
          ? (bulk.phase === 'collect'
            ? '正在收集可更新的插件…'
            : '正在更新 ' + String(Math.min(done + 1, totalCount)) + '/' + String(totalCount) + (bulk.current ? '：' + String(bulk.current) : ''))
          : '有 ' + String(updatableTotal) + ' 个插件可以更新'
        kids.push(el('div', { key: 'bulk', className: 'dsxpm-bulk' }, [
          el('div', { key: 'm', className: 'dsxpm-bulk-main' }, [
            el('div', { key: 't', className: 'dsxpm-bulk-title' }, [ico('download', 'i'), title]),
            el('div', { key: 's', className: 'dsxpm-meta', style: { marginTop: '4px' } }, [running
              ? '已更新 ' + String(Number(bulk.ok)) + ' 个 · 逐个安装，请勿关闭页面'
              : '一次更新全部，装完自动重载 profile 并刷新页面']),
            running ? el('div', { key: 'bar', className: 'dsxpm-bulk-bar' }, [el('i', { key: 'i', style: { width: String(pct) + '%' } })]) : null,
          ]),
          el('button', {
            key: 'go',
            type: 'button',
            className: 'dsxpm-btn dsxpm-btn-lg dsxpm-btn-primary',
            disabled: running || busy !== '' || reloading,
            onClick: updateAll,
          }, [running ? '更新中…' : '一键更新全部' + (updatableTotal > 0 ? '（' + String(updatableTotal) + '）' : '')]),
        ]))
      }

      // Cards are keyed by name AND index: plugin names are not unique in the
      // catalog (one 100-item page repeated a name four times), and a name-only key
      // makes React reuse the wrong nodes.
      const cards = list.map(function (it, idx) {
        const spec = String(it.name || '')
        const isBusy = busy === spec
        const removing = isBusy && busyKind === 'remove'
        const tags = []
        tags.push(el('span', { key: 'cat', className: 'dsxpm-chip dsxpm-cat' }, [String(catLabels[it.category] || it.category || '未分类')]))
        if (it.installed) tags.push(el('span', { key: 'in', className: 'dsxpm-chip dsxpm-installed' }, [ico('check', 'i', 11), '已安装' + (it.installedAs && it.installedAs !== spec ? '：' + String(it.installedAs) : '')]))
        // One version chip, not two: when there is an update it carries both sides.
        if (it.update) {
          tags.push(el('span', { key: 'v', className: 'dsxpm-chip dsxpm-update' }, [
            '可更新 ' + String(it.version) + (it.installedVersion ? '（当前 ' + String(it.installedVersion) + '）' : ''),
          ]))
        } else if (it.version) {
          tags.push(el('span', { key: 'v', className: 'dsxpm-chip' }, ['v' + String(it.version)]))
        }
        if (it.added) tags.push(el('span', { key: 'ad', className: 'dsxpm-chip' }, ['收录 ' + String(it.added)]))
        // A flag is a question, not a verdict: the numbers behind it are on the
        // detail page, and nothing is hidden because of it.
        const flags = Array.isArray(it.flags) ? it.flags : []
        if (flags.indexOf('spike-both') >= 0) {
          tags.push(el('span', { key: 'flag', className: 'dsxpm-chip dsxpm-flag', title: '星数与下载量在近期同时快速上涨，建议先核实再装' }, ['存疑 · 星数与下载同涨']))
        } else if (flags.indexOf('stars-only') >= 0) {
          tags.push(el('span', { key: 'flag', className: 'dsxpm-chip dsxpm-flag', title: '星数在涨，下载量没跟上' }, ['存疑 · 星数涨下载没动']))
        }
        const desc = zh ? (it.zh || it.en || '（无简介）') : (it.en || it.zh || '(no description)')
        const metrics = []
        if (it.stars) metrics.push(el('span', { key: 'st', className: 'dsxpm-chip' }, [ico('star', 'i', 11), fmt(it.stars)]))
        if (it.downloads) metrics.push(el('span', { key: 'dl', className: 'dsxpm-chip' }, [ico('download', 'i', 11), fmt(it.downloads)]))
        metrics.push(trendChip(it.trend, 'tr'))
        return el('div', {
          key: spec + '#' + String(idx),
          className: 'dsxpm-card' + (it.installed ? ' dsxpm-card-on' : ''),
          role: 'button',
          tabIndex: 0,
          title: '查看 ' + spec + ' 的详情',
          onClick: function () { openDetail(it) },
          onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(it) } },
        }, [
          el('div', { key: 'head', className: 'dsxpm-card-head' }, [
            el('div', { key: 'title', className: 'dsxpm-card-title' }, [
              el('span', { key: 'n', className: 'dsxpm-name' }, [spec]),
              it.owner ? el('span', { key: 'o', className: 'dsxpm-owner' }, ['@' + String(it.owner)]) : null,
            ]),
          ]),
          el('p', { key: 'desc', className: 'dsxpm-desc' }, [String(desc)]),
          el('div', { key: 'tags', className: 'dsxpm-tags' }, tags),
          el('div', { key: 'foot', className: 'dsxpm-card-foot' }, [
            el('div', { key: 'metrics', className: 'dsxpm-tags' }, metrics),
            el('div', { key: 'acts', className: 'dsxpm-card-actions' }, [
              el('button', {
                key: 'install',
                type: 'button',
                className: 'dsxpm-btn dsxpm-btn-sm' + (it.installed && !it.update ? '' : ' dsxpm-btn-primary'),
                disabled: busy !== '' || reloading,
                onClick: function (e) { e.stopPropagation(); install(it) },
                onKeyDown: function (e) { e.stopPropagation() },
              }, [isBusy && !removing
                ? (busyKind === 'update' ? '更新中…' : '安装中…')
                : (it.update ? '更新' : it.installed ? '重新安装' : '安装')]),
              it.installed && packageOf(it) !== ''
                ? (confirming === spec
                  ? el('span', { key: 'rm', className: 'dsxpm-bar', style: { gap: '4px', flexWrap: 'nowrap' } }, [
                    el('button', {
                      key: 'yes',
                      type: 'button',
                      className: 'dsxpm-btn dsxpm-btn-sm dsxpm-btn-danger' + (removing ? ' dsxpm-btn-busy-danger' : ''),
                      disabled: busy !== '' || reloading,
                      'aria-busy': removing ? 'true' : 'false',
                      onClick: function (e) { e.stopPropagation(); uninstall(it) },
                      onKeyDown: function (e) { e.stopPropagation() },
                    }, [removing ? '卸载中…' : '确认']),
                    el('button', {
                      key: 'no',
                      type: 'button',
                      className: 'dsxpm-btn dsxpm-btn-sm',
                      disabled: busy !== '' || reloading,
                      onClick: function (e) { e.stopPropagation(); setConfirming('') },
                      onKeyDown: function (e) { e.stopPropagation() },
                    }, ['取消']),
                  ])
                  : el('button', {
                    key: 'rm',
                    type: 'button',
                    className: 'dsxpm-btn dsxpm-btn-sm dsxpm-btn-danger',
                    disabled: busy !== '' || reloading,
                    title: '从当前 profile 卸载 ' + packageOf(it),
                    onClick: function (e) { e.stopPropagation(); setConfirming(spec) },
                    onKeyDown: function (e) { e.stopPropagation() },
                  }, ['卸载']))
                : null,
            ]),
          ]),
        ])
      })

      if (!loading && list.length === 0) {
        const filtered = appliedSearch !== '' || category !== ''
        const emptyText = installedMode
          ? (filtered ? '已安装的插件里没有匹配项。' : '还没有安装任何插件。去「全部插件」标签挑一个吧。')
          : updatableMode
            ? (filtered ? '可更新的插件里没有匹配项。' : '没有可更新的插件，全部都是最新的。')
            : (only === 'installed' ? '没有已安装的插件。' : '暂无数据或没有匹配的插件。')
        kids.push(el('div', { key: 'empty', className: 'dsxpm-empty' }, [
          el('div', { key: 'i', className: 'dsxpm-empty-ico' }, [ico(updatableMode ? 'check' : 'grid', null, 26)]),
          el('div', { key: 't' }, [emptyText]),
          filtered ? el('button', { key: 'b', type: 'button', className: 'dsxpm-btn dsxpm-btn-sm', style: { marginTop: '6px' }, onClick: resetFilters }, ['清除筛选']) : null,
        ]))
      } else {
        kids.push(el('div', { key: 'list', className: 'dsxpm-list' }, cards))
      }

      if (!loading && list.length > 0 && list.length < total) {
        kids.push(el('div', { key: 'morebar', className: 'dsxpm-more' }, [
          el('button', { key: 'more', type: 'button', className: 'dsxpm-btn', disabled: more, onClick: function () { query(list.length, true, false) } }, [more ? '加载中…' : ('加载更多（还剩 ' + String(total - list.length) + ' 个）')]),
        ]))
      }

      return el('div', { className: 'dsxpm-root' }, kids)
    }

    const inject = ['slots']

    function MarketView () {
      return el('section', { className: 'dsxpm-page', 'aria-label': 'DSH 插件市场' }, [
        el('div', { className: 'dsxpm-page-scroll' }, [
          el('div', { className: 'dsxpm-page-content' }, [
            el(MarketPage),
          ]),
        ]),
      ])
    }

    function MarketIcon (props) {
      const size = props && typeof props.size === 'number' ? props.size : 20
      return el('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, [
        el('path', { d: 'M6 7h12l2 14H4L6 7Z' }),
        el('path', { d: 'M9 7V6a3 3 0 0 1 6 0v1' }),
      ])
    }

    function apply (ctx) {
      ctx.effect(() => insertCss(), '@swipa5fox/dsh-plugin-market: styles')
      // The host selects main views by the matching sidebar entry id / view key.
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'swipa5fox-market',
      }, MarketView))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'swipa5fox-market',
        order: 25,
        label: '插件市场',
      }, MarketIcon))
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})

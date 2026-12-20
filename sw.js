<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Tallinn Transport Live — OpenStreetMap & GTFS</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js" crossorigin=""></script>
  <style>
    :root {
      --glass-bg: rgba(255, 255, 255, 0.72);
      --glass-bg-strong: rgba(255, 255, 255, 0.86);
      --glass-border: rgba(255, 255, 255, 0.65);
      --glass-shadow: 0 12px 36px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.85);
      --text-main: #0f172a;
      --text-muted: #475569;
      --accent: #2563eb;
      --accent-soft: rgba(37, 99, 235, 0.14);
      --bus-color: #16a34a;
      --tram-color: #dc2626;
      --trolley-color: #0284c7;
      --night-color: #7c3aed;
      --radius-pill: 999px;
      --radius-card: 24px;
    }

    body.dark-theme {
      --glass-bg: rgba(15, 23, 42, 0.72);
      --glass-bg-strong: rgba(15, 23, 42, 0.88);
      --glass-border: rgba(255, 255, 255, 0.16);
      --glass-shadow: 0 14px 40px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #3b82f6;
      --accent-soft: rgba(59, 130, 246, 0.22);
    }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
      background: #0f172a;
      overflow: hidden;
    }

    #map {
      position: fixed; inset: 0; width: 100%; height: 100%; z-index: 1;
    }
    .leaflet-control-zoom, .leaflet-control-attribution { display: none !important; }

    .liquid-glass {
      background: var(--glass-bg);
      backdrop-filter: blur(24px) saturate(185%);
      -webkit-backdrop-filter: blur(24px) saturate(185%);
      border: 1px solid var(--glass-border);
      box-shadow: var(--glass-shadow);
    }

    /* Top Bar */
    .top-bar {
      position: fixed;
      top: max(12px, env(safe-area-inset-top));
      left: 12px; right: 12px;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    }

    .top-row {
      display: flex;
      align-items: center;
      gap: 8px;
      pointer-events: auto;
    }

    .search-pill {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: var(--radius-pill);
      min-width: 0;
    }

    .search-pill input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-main);
      font-size: 14px;
      outline: none;
      min-width: 0;
    }
    .search-pill input::placeholder { color: var(--text-muted); }

    .icon-btn {
      width: 40px; height: 40px;
      border-radius: 50%;
      border: 1px solid var(--glass-border);
      background: var(--glass-bg);
      backdrop-filter: blur(22px) saturate(180%);
      -webkit-backdrop-filter: blur(22px) saturate(180%);
      box-shadow: var(--glass-shadow);
      color: var(--text-main);
      display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer;
      transition: transform 0.16s ease, background 0.2s ease;
      flex-shrink: 0;
    }
    .icon-btn:active { transform: scale(0.92); }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: var(--radius-pill);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.16s ease;
    }
    .status-pill:active { transform: scale(0.95); }

    .dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #f59e0b;
      box-shadow: 0 0 8px #f59e0b;
    }
    .dot.live { background: #22c55e; box-shadow: 0 0 8px #22c55e; }
    .dot.sched { background: #3b82f6; box-shadow: 0 0 8px #3b82f6; }
    .dot.err { background: #ef4444; box-shadow: 0 0 8px #ef4444; }

    /* Filter Chips */
    .filter-row {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      pointer-events: auto;
      padding-bottom: 2px;
    }
    .filter-row::-webkit-scrollbar { display: none; }

    .chip {
      padding: 6px 13px;
      border-radius: var(--radius-pill);
      font-size: 12px;
      font-weight: 600;
      border: 1px solid var(--glass-border);
      background: var(--glass-bg);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      color: var(--text-main);
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.18s ease;
      display: inline-flex; align-items: center; gap: 5px;
    }
    .chip.active {
      background: var(--accent);
      color: #fff;
      border-color: rgba(255,255,255,0.4);
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);
    }

    /* Search Dropdown */
    .search-results {
      position: fixed;
      top: calc(max(12px, env(safe-area-inset-top)) + 92px);
      left: 12px; right: 12px;
      max-height: 46vh;
      overflow-y: auto;
      border-radius: 20px;
      z-index: 1050;
      display: none;
      padding: 6px;
    }
    .search-results.open { display: block; }
    .search-item {
      padding: 10px 12px;
      border-radius: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
      gap: 10px;
    }
    .search-item:hover { background: var(--accent-soft); }

    /* Bottom Dock */
    .bottom-dock {
      position: fixed;
      bottom: max(14px, env(safe-area-inset-bottom));
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 7px 10px;
      border-radius: var(--radius-pill);
      max-width: calc(100vw - 20px);
      overflow-x: auto;
      scrollbar-width: none;
      transition: opacity 0.22s ease, transform 0.22s ease;
    }
    .bottom-dock::-webkit-scrollbar { display: none; }
    .bottom-dock.hidden {
      opacity: 0;
      pointer-events: none;
      transform: translate(-50%, 24px);
    }

    .dock-btn {
      height: 36px;
      min-width: 36px;
      padding: 0 11px;
      border-radius: var(--radius-pill);
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-main);
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.16s ease, transform 0.14s ease;
    }
    .dock-btn:hover { background: var(--accent-soft); }
    .dock-btn:active { transform: scale(0.93); }
    .dock-btn.active {
      background: var(--accent);
      color: #fff;
    }
    .dock-sep {
      width: 1px;
      height: 20px;
      background: var(--glass-border);
      flex-shrink: 0;
    }

    /* Stop Bottom Sheet */
    .stop-sheet {
      position: fixed;
      left: 10px; right: 10px;
      bottom: max(10px, env(safe-area-inset-bottom));
      max-height: 76dvh;
      z-index: 1100;
      border-radius: var(--radius-card);
      display: flex;
      flex-direction: column;
      transform: translateY(115%);
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      overflow: hidden;
    }
    .stop-sheet.open { transform: translateY(0); }

    .sheet-header {
      padding: 14px 16px 10px;
      border-bottom: 1px solid var(--glass-border);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
    }

    .sheet-tabs {
      display: flex;
      gap: 6px;
      padding: 8px 16px;
      border-bottom: 1px solid var(--glass-border);
      overflow-x: auto;
    }

    .sheet-body {
      padding: 12px 16px 22px;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    /* Route Badges */
    .route-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 34px;
      height: 24px;
      padding: 0 7px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 800;
      color: #fff;
      background: var(--bus-color);
      cursor: pointer;
    }
    .route-badge.tram { background: var(--tram-color); }
    .route-badge.trolley { background: var(--trolley-color); }
    .route-badge.night { background: var(--night-color); }

    .dep-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 12px;
      border-radius: 14px;
      background: rgba(148, 163, 184, 0.12);
      gap: 10px;
    }
    .dep-row.next {
      background: var(--accent-soft);
      border: 1px solid rgba(37, 99, 235, 0.35);
    }

    /* Modals */
    .modal-backdrop {
      position: fixed; inset: 0;
      background: rgba(2, 6, 23, 0.48);
      backdrop-filter: blur(6px);
      z-index: 2000;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 14px;
    }
    .modal-backdrop.open { display: flex; }

    .modal-card {
      width: 100%;
      max-width: 520px;
      max-height: 88dvh;
      border-radius: var(--radius-card);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--glass-bg-strong);
    }

    .modal-header {
      padding: 16px 18px 12px;
      border-bottom: 1px solid var(--glass-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .modal-body {
      padding: 14px 18px 28px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 13px;
      line-height: 1.45;
    }

    .btn-primary {
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: var(--radius-pill);
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .btn-secondary {
      background: rgba(148, 163, 184, 0.18);
      color: var(--text-main);
      border: 1px solid var(--glass-border);
      border-radius: var(--radius-pill);
      padding: 9px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    .code-block-pre {
      background: #0f172a;
      color: #e2e8f0;
      padding: 14px 16px;
      border-radius: 14px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      line-height: 1.45;
      overflow-x: auto;
      white-space: pre;
      margin: 0;
      border: 1px solid rgba(255,255,255,0.12);
    }

    .drop-zone {
      border: 2px dashed rgba(37, 99, 235, 0.45);
      border-radius: 18px;
      padding: 18px;
      text-align: center;
      cursor: pointer;
      background: var(--accent-soft);
    }

    .progress-bar {
      width: 100%; height: 8px;
      border-radius: 99px;
      background: rgba(148, 163, 184, 0.25);
      overflow: hidden;
    }
    .progress-fill {
      height: 100%; width: 0%;
      background: var(--accent);
      transition: width 0.15s ease;
    }

    /* Vehicle Marker */
    .veh-marker {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .veh-pill {
      padding: 2px 6px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 800;
      color: #fff;
      border: 1.5px solid #fff;
      box-shadow: 0 3px 10px rgba(0,0,0,0.32);
      white-space: nowrap;
      line-height: 1.2;
    }
    .veh-arrow {
      position: absolute;
      top: -6px;
      width: 0; height: 0;
      border-left: 5px solid transparent;
      border-right: 5px solid transparent;
      border-bottom: 7px solid #0f172a;
      transform-origin: 50% 18px;
    }
  </style>
</head>
<body>

<div id="map"></div>

<!-- Top Floating Glass Bar -->
<div class="top-bar">
  <div class="top-row">
    <div class="search-pill liquid-glass">
      <span>🔍</span>
      <input id="searchInput" type="text" placeholder="Остановка или маршрут (напр. Viru, 42, 1A)..." autocomplete="off" />
      <button id="clearSearchBtn" style="display:none;border:none;background:none;color:var(--text-muted);cursor:pointer;font-size:15px;">✕</button>
    </div>
    <button class="status-pill liquid-glass" id="gpsStatusBtn" title="Диагностика GPS и режимов">
      <span class="dot" id="gpsDot"></span>
      <span id="gpsStatusText">GPS...</span>
    </button>
    <button class="icon-btn" id="openGtfsBtn" title="База GTFS (tallinn.zip)">📦</button>
  </div>

  <div class="filter-row">
    <button class="chip active" data-filter="all">Все</button>
    <button class="chip" data-filter="bus">🚌 Автобусы</button>
    <button class="chip" data-filter="tram">🚋 Трамваи</button>
    <button class="chip" data-filter="trolley">🚎 Троллейбусы</button>
    <button class="chip" data-filter="night">🌙 Ночные</button>
    <button class="chip" id="clearRouteFilterBtn" style="display:none;background:#ef4444;color:#fff;">✕ Сброс линии</button>
  </div>
</div>

<div class="search-results liquid-glass" id="searchResults"></div>

<!-- Bottom Floating Liquid Glass Dock -->
<div class="bottom-dock liquid-glass" id="bottomDock">
  <button class="dock-btn" id="zoomOutBtn" title="Отдалить">−</button>
  <button class="dock-btn" id="zoomInBtn" title="Приблизить">+</button>
  <div class="dock-sep"></div>
  <button class="dock-btn" id="locateBtn" title="Моё местоположение">📍</button>
  <button class="dock-btn" id="centerTallinnBtn" title="Центр Таллина">🏛️</button>
  <button class="dock-btn active" id="toggleStopsBtn" title="Показать/скрыть остановки">🚏 Остановки</button>
  <div class="dock-sep"></div>
  <button class="dock-btn active" data-layer="osm">OSM</button>
  <button class="dock-btn" data-layer="light">Светлая</button>
  <button class="dock-btn" data-layer="dark">Тёмная</button>
</div>

<!-- Stop Details Bottom Sheet -->
<div class="stop-sheet liquid-glass" id="stopSheet">
  <div class="sheet-header">
    <div style="min-width:0;">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <h3 id="sheetStopName" style="margin:0;font-size:17px;">Остановка</h3>
        <span id="sheetStopCode" style="font-size:11px;padding:2px 7px;border-radius:6px;background:rgba(148,163,184,0.2);font-weight:600;"></span>
      </div>
      <div id="sheetStopMeta" style="font-size:12px;color:var(--text-muted);margin-top:3px;"></div>
      <div id="sheetStopRoutes" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;"></div>
    </div>
    <div style="display:flex;gap:6px;flex-shrink:0;">
      <a id="googleMapsLink" href="#" target="_blank" rel="noopener" class="btn-secondary" style="text-decoration:none;padding:7px 10px;" title="Проверить платформу на Google Картах">🗺️ Google</a>
      <button class="icon-btn" id="closeSheetBtn" style="width:34px;height:34px;">✕</button>
    </div>
  </div>
  <div class="sheet-tabs">
    <button class="chip active" data-tab="live">⚡ Ближайшие / Live</button>
    <button class="chip" data-tab="schedule">🕒 Расписание на день</button>
    <select id="dayProfileSelect" class="chip" style="outline:none;">
      <option value="today">Сегодня</option>
      <option value="weekday">Будни (Пн–Пт)</option>
      <option value="saturday">Суббота</option>
      <option value="sunday">Воскресенье</option>
    </select>
  </div>
  <div class="sheet-body" id="sheetBody"></div>
</div>

<!-- GTFS Upload / Sources Modal -->
<div class="modal-backdrop" id="gtfsModal">
  <div class="modal-card liquid-glass">
    <div class="modal-header">
      <div>
        <div style="font-weight:700;font-size:16px;">База данных GTFS Таллина</div>
        <div style="font-size:12px;color:var(--text-muted);" id="gtfsFeedStatus">Загрузите tallinn.zip для точных остановок и расписаний</div>
      </div>
      <button class="icon-btn" id="closeGtfsModalBtn" style="width:34px;height:34px;">✕</button>
    </div>
    <div class="modal-body">
      <div class="drop-zone" id="dropZone">
        <div style="font-size:26px;margin-bottom:6px;">📂</div>
        <div style="font-weight:700;margin-bottom:4px;">Перетащите сюда tallinn.zip или нажмите для выбора</div>
        <div style="font-size:12px;color:var(--text-muted);">Поддерживается локальный архив с stops.txt, routes.txt, trips.txt, stop_times.txt и shapes.txt</div>
        <input type="file" id="gtfsFileInput" accept=".zip" style="display:none;" />
      </div>

      <div id="gtfsProgressWrap" style="display:none;">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
          <span id="gtfsProgressLabel">Чтение архива...</span>
          <span id="gtfsProgressPct">0%</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" id="gtfsProgressFill"></div></div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-primary" id="fetchOnlineGtfsBtn">🌐 Скачать из сети (Remix / Peatus)</button>
        <button class="btn-secondary" id="clearDbBtn">🗑️ Очистить кэш</button>
      </div>

      <div id="feedInfoBox" style="padding:10px 12px;border-radius:14px;background:rgba(148,163,184,0.14);font-size:12px;">
        <strong>Источники открытых данных:</strong><br/>
        • GTFS Таллин: <code>eu-gtfs.remix.com/tallinn.zip</code><br/>
        • Национальный GTFS / API: <code>peatus.ee</code> (f-ud-tallinn)<br/>
        • Live GPS и SIRI: <code>transport.tallinn.ee/gps.txt</code>
      </div>
    </div>
  </div>
</div>

<!-- GPS Diagnostics & Proxy Modal -->
<div class="modal-backdrop" id="gpsModal">
  <div class="modal-card liquid-glass">
    <div class="modal-header">
      <div>
        <div style="font-weight:700;font-size:16px;">Live GPS и режим движения</div>
        <div style="font-size:12px;color:var(--text-muted);">transport.tallinn.ee/gps.txt и расписание GTFS</div>
      </div>
      <button class="icon-btn" id="closeGpsModalBtn" style="width:34px;height:34px;">✕</button>
    </div>
    <div class="modal-body">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="chip active" id="tabChannelsBtn">Каналы GPS</button>
        <button class="chip" id="tabProxyScriptBtn">Скрипт cors_proxy.py</button>
      </div>

      <div id="channelsPane" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-primary" id="retryGpsBtn">🔄 Перепроверить GPS</button>
          <button class="btn-secondary" id="toggleSimBtn">🕒 Режим: По расписанию GTFS</button>
        </div>

        <div style="display:flex;gap:6px;">
          <input id="customProxyInput" type="text" placeholder="Свой CORS-прокси (напр. http://127.0.0.1:8080/?url=)"
                 style="flex:1;padding:8px 12px;border-radius:12px;border:1px solid var(--glass-border);background:rgba(148,163,184,0.12);color:var(--text-main);font-size:12px;outline:none;" />
          <button class="btn-secondary" id="saveProxyBtn">Сохранить</button>
        </div>

        <div id="channelList" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>

      <div id="proxyScriptPane" style="display:none;flex-direction:column;gap:10px;">
        <div>
          При открытии локального HTML-файла браузеры блокируют прямые запросы к <code>transport.tallinn.ee</code> из-за политики CORS.
          Скачайте <code>cors_proxy.py</code> и запустите его командой <code>python cors_proxy.py</code> — приложение автоматически подключится к <code>127.0.0.1:8080</code>.
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-primary" id="downloadProxyBtn">⬇️ Скачать cors_proxy.py</button>
          <button class="btn-secondary" id="copyProxyBtn">📋 Копировать код</button>
        </div>
        <pre class="code-block-pre" id="pythonProxyCode">from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from urllib.request import urlopen, Request

class Proxy(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        u = unquote(qs.get('url', [''])[0])
        if not u.startswith(('http://', 'https://')):
            self.send_response(400)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            return
        try:
            req = Request(u, headers={'User-Agent': 'TallinnGTFS/1.0'})
            with urlopen(req, timeout=10) as r:
                body = r.read()
                self.send_response(r.status)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Type', r.headers.get('Content-Type', 'text/plain; charset=utf-8'))
                self.end_headers()
                self.wfile.write(body)
        except Exception:
            self.send_response(502)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()

if __name__ == '__main__':
    print('Tallinn GPS CORS Proxy running on http://127.0.0.1:8080')
    ThreadingHTTPServer(('127.0.0.1', 8080), Proxy).serve_forever()</pre>
      </div>
    </div>
  </div>
</div>

<script>
(() => {
  // ---------- Map Initialization ----------
  const TALLINN_CENTER = [59.4370, 24.7536];
  const map = L.map('map', { zoomControl: false, attributionControl: false }).setView(TALLINN_CENTER, 13);

  const layers = {
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }),
    light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { maxZoom: 19 }),
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19 })
  };
  let activeLayer = 'osm';
  layers.osm.addTo(map);

  const canvasRenderer = L.canvas({ padding: 0.5 });
  const stopsLayer = L.layerGroup().addTo(map);
  const routeShapeLayer = L.layerGroup().addTo(map);
  const vehiclesLayer = L.layerGroup().addTo(map);
  let userMarker = null;

  // ---------- App State ----------
  const state = {
    stops: new Map(),        // stop_id -> { id, code, name, lat, lon, routes: Set }
    routes: new Map(),       // route_id -> { id, short, long, type, color }
    shapes: new Map(),       // shape_id -> [[lat, lon], ...]
    stopTimes: new Map(),    // stop_id -> [{ routeId, headsign, depSec, serviceId, shapeId }]
    services: new Map(),     // service_id -> { days: [0..6], start, end, added: Set, removed: Set }
    vehicles: new Map(),     // vehId -> { id, type, line, lat, lon, bearing, speed }
    vehicleMarkers: new Map(),
    filterType: 'all',
    filterLine: null,
    selectedStopId: null,
    activeTab: 'live',
    showStops: true,
    mode: 'auto',            // 'auto' | 'live' | 'schedule'
    workingProxy: null,
    customProxy: localStorage.getItem('tallinn_custom_proxy') || '',
    channelStatus: {}
  };

  document.getElementById('customProxyInput').value = state.customProxy;

  // ---------- Fallback Core Stops (used until tallinn.zip is loaded) ----------
  const CORE_STOPS = [
    { id: '11608-1', code: '11608', name: 'Viru keskus 1', lat: 59.43691, lon: 24.75563, routes: ['1', '8', '34', '38'] },
    { id: '11609-1', code: '11609', name: 'Hobujaama', lat: 59.43768, lon: 24.75742, routes: ['1', '2', '3', '4', '5', '18', '20', '40'] },
    { id: '10101-1', code: '10101', name: 'Vabaduse väljak', lat: 59.43374, lon: 24.74451, routes: ['3', '4', '16', '23', '24', '36', '40', '42'] },
    { id: '10501-1', code: '10501', name: 'Balti jaam', lat: 59.43992, lon: 24.73765, routes: ['1', '2', '5', '8', '21', '41', '59'] },
    { id: '12001-1', code: '12001', name: 'Lennujaam', lat: 59.41654, lon: 24.79912, routes: ['2', '4', '15', '49', '65'] },
    { id: '13001-1', code: '13001', name: 'Ülemiste jaam', lat: 59.42275, lon: 24.79392, routes: ['4', '7', '15', '45', '49', '65'] },
    { id: '14001-1', code: '14001', name: 'Mustamäe', lat: 59.40342, lon: 24.66125, routes: ['1', '5', '9', '24', '36'] },
    { id: '15001-1', code: '15001', name: 'Väike-Õismäe', lat: 59.41485, lon: 24.64012, routes: ['4', '10', '13', '16', '22', '36', '42', '45'] },
    { id: '16001-1', code: '16001', name: 'Priisle', lat: 59.45015, lon: 24.87842, routes: ['12', '29', '54', '60', '63', '65'] },
    { id: '17001-1', code: '17001', name: 'Pirita', lat: 59.46825, lon: 24.83441, routes: ['1', '6', '8', '34', '38', '49'] }
  ];

  function loadFallbackStops() {
    CORE_STOPS.forEach(s => {
      state.stops.set(s.id, {
        id: s.id, code: s.code, name: s.name, lat: s.lat, lon: s.lon,
        routes: new Set(s.routes)
      });
    });
    renderStops();
  }

  // ---------- IndexedDB Cache ----------
  const DB_NAME = 'TallinnGTFS_DB_v2';
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('gtfs');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveGtfsCache(payload) {
    try {
      const db = await openDB();
      const tx = db.transaction('gtfs', 'readwrite');
      tx.objectStore('gtfs').put(payload, 'tallinn_data');
    } catch (e) { console.warn('IDB save skipped', e); }
  }

  async function loadGtfsCache() {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction('gtfs', 'readonly');
        const req = tx.objectStore('gtfs').get('tallinn_data');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  }

  async function clearGtfsCache() {
    try {
      const db = await openDB();
      const tx = db.transaction('gtfs', 'readwrite');
      tx.objectStore('gtfs').delete('tallinn_data');
    } catch {}
  }

  // ---------- CSV Line Splitter ----------
  function parseCsvRow(line) {
    const out = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        out.push(cur); cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  }

  function timeToSec(t) {
    if (!t) return -1;
    const p = t.split(':');
    if (p.length < 2) return -1;
    return (+p[0]) * 3600 + (+p[1]) * 60 + (+(p[2] || 0));
  }

  function secToTime(sec) {
    const h = Math.floor(sec / 3600) % 24;
    const m = Math.floor((sec % 3600) / 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function getVehicleCategory(routeShort, routeType) {
    const s = String(routeShort || '').trim();
    if (/^9[1-9]$/.test(s)) return 'night';
    const t = Number(routeType);
    if (t === 0 || t === 900) return 'tram';
    if (t === 11 || t === 800) return 'trolley';
    if (['1', '2', '3', '4', '5'].includes(s) && t === 0) return 'tram';
    return 'bus';
  }

  // ---------- Streaming GTFS Zip Parser ----------
  async function parseGtfsZip(arrayBuffer) {
    const progWrap = document.getElementById('gtfsProgressWrap');
    const progFill = document.getElementById('gtfsProgressFill');
    const progLabel = document.getElementById('gtfsProgressLabel');
    const progPct = document.getElementById('gtfsProgressPct');
    progWrap.style.display = 'block';

    const setProg = (pct, text) => {
      progFill.style.width = pct + '%';
      progPct.textContent = Math.round(pct) + '%';
      progLabel.textContent = text;
    };

    setProg(5, 'Распаковка ZIP-архива...');
    const zip = await JSZip.loadAsync(arrayBuffer);

    const readText = async (name) => zip.file(name) ? await zip.file(name).async('string') : '';

    // 1. Routes
    setProg(12, 'Обработка routes.txt...');
    const routesTxt = await readText('routes.txt');
    const newRoutes = new Map();
    if (routesTxt) {
      const lines = routesTxt.split(/\r?\n/);
      const hdr = parseCsvRow(lines[0]);
      const idx = {
        id: hdr.indexOf('route_id'),
        short: hdr.indexOf('route_short_name'),
        long: hdr.indexOf('route_long_name'),
        type: hdr.indexOf('route_type'),
        color: hdr.indexOf('route_color')
      };
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const c = parseCsvRow(lines[i]);
        const id = c[idx.id];
        if (!id) continue;
        const short = c[idx.short] || id;
        const type = c[idx.type] || '3';
        newRoutes.set(id, {
          id,
          short,
          long: c[idx.long] || '',
          type,
          cat: getVehicleCategory(short, type),
          color: c[idx.color] ? '#' + c[idx.color] : null
        });
      }
    }

    // 2. Stops (Tallinn & Harjumaa bounding box)
    setProg(22, 'Обработка stops.txt...');
    const stopsTxt = await readText('stops.txt');
    const newStops = new Map();
    if (stopsTxt) {
      const lines = stopsTxt.split(/\r?\n/);
      const hdr = parseCsvRow(lines[0]);
      const idx = {
        id: hdr.indexOf('stop_id'),
        code: hdr.indexOf('stop_code'),
        name: hdr.indexOf('stop_name'),
        lat: hdr.indexOf('stop_lat'),
        lon: hdr.indexOf('stop_lon')
      };
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const c = parseCsvRow(lines[i]);
        const id = c[idx.id];
        const lat = parseFloat(c[idx.lat]);
        const lon = parseFloat(c[idx.lon]);
        if (!id || isNaN(lat) || isNaN(lon)) continue;
        if (lat < 59.18 || lat > 59.62 || lon < 24.30 || lon > 25.25) continue;
        newStops.set(id, {
          id,
          code: idx.code >= 0 ? (c[idx.code] || '') : '',
          name: c[idx.name] || id,
          lat,
          lon,
          routes: new Set()
        });
      }
    }

    // 3. Calendar & Calendar Dates
    setProg(30, 'Обработка календаря...');
    const newServices = new Map();
    const calTxt = await readText('calendar.txt');
    if (calTxt) {
      const lines = calTxt.split(/\r?\n/);
      const hdr = parseCsvRow(lines[0]);
      const sidIdx = hdr.indexOf('service_id');
      const dayCols = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map(d => hdr.indexOf(d));
      const stIdx = hdr.indexOf('start_date');
      const enIdx = hdr.indexOf('end_date');
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const c = parseCsvRow(lines[i]);
        const sid = c[sidIdx];
        if (!sid) continue;
        newServices.set(sid, {
          days: dayCols.map(ci => ci >= 0 && c[ci] === '1'),
          start: stIdx >= 0 ? c[stIdx] : '20000101',
          end: enIdx >= 0 ? c[enIdx] : '20991231',
          added: new Set(),
          removed: new Set()
        });
      }
    }
    const calDatesTxt = await readText('calendar_dates.txt');
    if (calDatesTxt) {
      const lines = calDatesTxt.split(/\r?\n/);
      const hdr = parseCsvRow(lines[0]);
      const sidIdx = hdr.indexOf('service_id');
      const dtIdx = hdr.indexOf('date');
      const exIdx = hdr.indexOf('exception_type');
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const c = parseCsvRow(lines[i]);
        const sid = c[sidIdx], dt = c[dtIdx], ex = c[exIdx];
        if (!sid || !dt) continue;
        if (!newServices.has(sid)) {
          newServices.set(sid, { days: [false,false,false,false,false,false,false], start: '20000101', end: '20991231', added: new Set(), removed: new Set() });
        }
        if (ex === '1') newServices.get(sid).added.add(dt);
        else if (ex === '2') newServices.get(sid).removed.add(dt);
      }
    }

    // 4. Trips
    setProg(38, 'Обработка trips.txt...');
    const tripsTxt = await readText('trips.txt');
    const tripsMap = new Map(); // trip_id -> { routeId, serviceId, headsign, shapeId }
    if (tripsTxt) {
      const lines = tripsTxt.split(/\r?\n/);
      const hdr = parseCsvRow(lines[0]);
      const idx = {
        route: hdr.indexOf('route_id'),
        service: hdr.indexOf('service_id'),
        trip: hdr.indexOf('trip_id'),
        head: hdr.indexOf('trip_headsign'),
        shape: hdr.indexOf('shape_id')
      };
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const c = parseCsvRow(lines[i]);
        const tid = c[idx.trip];
        if (!tid) continue;
        tripsMap.set(tid, {
          routeId: c[idx.route],
          serviceId: c[idx.service],
          headsign: idx.head >= 0 ? c[idx.head] : '',
          shapeId: idx.shape >= 0 ? c[idx.shape] : ''
        });
      }
    }

    // 5. Shapes (decimated every 2nd point for fast rendering)
    setProg(46, 'Обработка геометрии shapes.txt...');
    const shapesTxt = await readText('shapes.txt');
    const newShapes = new Map();
    if (shapesTxt) {
      const lines = shapesTxt.split(/\r?\n/);
      const hdr = parseCsvRow(lines[0]);
      const idx = {
        id: hdr.indexOf('shape_id'),
        lat: hdr.indexOf('shape_pt_lat'),
        lon: hdr.indexOf('shape_pt_lon'),
        seq: hdr.indexOf('shape_pt_sequence')
      };
      const rawShapes = new Map();
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const c = parseCsvRow(lines[i]);
        const id = c[idx.id];
        if (!id) continue;
        const lat = parseFloat(c[idx.lat]);
        const lon = parseFloat(c[idx.lon]);
        const seq = parseInt(c[idx.seq] || i, 10);
        if (!rawShapes.has(id)) rawShapes.set(id, []);
        rawShapes.get(id).push([seq, lat, lon]);
      }
      rawShapes.forEach((pts, id) => {
        pts.sort((a, b) => a[0] - b[0]);
        const dec = [];
        for (let k = 0; k < pts.length; k += 2) dec.push([pts[k][1], pts[k][2]]);
        if (pts.length > 1) {
          const last = pts[pts.length - 1];
          dec.push([last[1], last[2]]);
        }
        newShapes.set(id, dec);
      });
    }

    // 6. Stop Times (non-blocking chunked parser)
    const newStopTimes = new Map();
    const stopTimesTxt = await readText('stop_times.txt');
    if (stopTimesTxt) {
      const len = stopTimesTxt.length;
      let pos = stopTimesTxt.indexOf('\n');
      const hdr = parseCsvRow(stopTimesTxt.slice(0, pos).trim());
      pos++;
      const idx = {
        trip: hdr.indexOf('trip_id'),
        dep: hdr.indexOf('departure_time'),
        arr: hdr.indexOf('arrival_time'),
        stop: hdr.indexOf('stop_id')
      };

      let lineCount = 0;
      while (pos < len) {
        let next = stopTimesTxt.indexOf('\n', pos);
        if (next === -1) next = len;
        const line = stopTimesTxt.slice(pos, next).trim();
        pos = next + 1;
        if (!line) continue;

        const c = parseCsvRow(line);
        const stopId = c[idx.stop];
        const stopObj = newStops.get(stopId);
        if (stopObj) {
          const trip = tripsMap.get(c[idx.trip]);
          if (trip) {
            const route = newRoutes.get(trip.routeId);
            if (route) stopObj.routes.add(route.short);
            const depSec = timeToSec(c[idx.dep] || c[idx.arr]);
            if (depSec >= 0) {
              if (!newStopTimes.has(stopId)) newStopTimes.set(stopId, []);
              newStopTimes.get(stopId).push({
                routeId: trip.routeId,
                headsign: trip.headsign,
                depSec,
                serviceId: trip.serviceId,
                shapeId: trip.shapeId
              });
            }
          }
        }

        lineCount++;
        if (lineCount % 45000 === 0) {
          setProg(52 + (pos / len) * 44, `Индексация расписания (${Math.round(pos / 1048576)} МБ)...`);
          await new Promise(r => setTimeout(r, 0));
        }
      }
    }

    newStopTimes.forEach(arr => arr.sort((a, b) => a.depSec - b.depSec));

    const feedTxt = await readText('feed_info.txt');

    state.stops = newStops;
    state.routes = newRoutes;
    state.shapes = newShapes;
    state.stopTimes = newStopTimes;
    state.services = newServices;

    setProg(98, 'Сохранение в кэш браузера...');
    await saveGtfsCache({
      stops: Array.from(newStops.entries()).map(([k, v]) => [k, { ...v, routes: Array.from(v.routes) }]),
      routes: Array.from(newRoutes.entries()),
      shapes: Array.from(newShapes.entries()),
      stopTimes: Array.from(newStopTimes.entries()),
      services: Array.from(newServices.entries()).map(([k, v]) => [k, { ...v, added: Array.from(v.added), removed: Array.from(v.removed) }]),
      feedTxt
    });

    setProg(100, 'Готово!');
    setTimeout(() => { progWrap.style.display = 'none'; }, 700);
    updateGtfsStatusUI(feedTxt);
    renderStops();
  }

  function updateGtfsStatusUI(feedTxt) {
    document.getElementById('gtfsFeedStatus').textContent =
      `Загружено: ${state.stops.size} остановок, ${state.routes.size} маршрутов`;
    if (feedTxt) {
      document.getElementById('feedInfoBox').innerHTML =
        `<strong>Активная база GTFS:</strong> ${state.stops.size} остановок • ${state.routes.size} маршрутов<br/><pre style="margin:6px 0 0;font-size:11px;white-space:pre-wrap;">${feedTxt.trim()}</pre>`;
    }
  }

  // ---------- Render Stops on Canvas ----------
  function renderStops() {
    stopsLayer.clearLayers();
    if (!state.showStops) return;
    const zoom = map.getZoom();
    const radius = zoom >= 16 ? 6 : zoom >= 14 ? 4.5 : 3.2;

    state.stops.forEach(stop => {
      if (state.filterLine && !stop.routes.has(state.filterLine)) return;
      const isSelected = stop.id === state.selectedStopId;
      const marker = L.circleMarker([stop.lat, stop.lon], {
        renderer: canvasRenderer,
        radius: isSelected ? 8 : radius,
        fillColor: isSelected ? '#ef4444' : '#2563eb',
        color: '#ffffff',
        weight: isSelected ? 2.5 : 1.2,
        fillOpacity: 0.92
      });
      marker.on('click', () => openStopSheet(stop.id));
      if (zoom >= 16) {
        marker.bindTooltip(stop.name, { permanent: true, direction: 'top', offset: [0, -6], className: 'stop-lbl' });
      }
      marker.addTo(stopsLayer);
    });
  }

  map.on('zoomend', () => {
    if (map.getZoom() >= 15 || map.getZoom() <= 13) renderStops();
  });

  // ---------- Stop Details Sheet & Departures ----------
  function isServiceActive(serviceId, profile) {
    const srv = state.services.get(serviceId);
    if (!srv) return true;
    if (profile === 'weekday') return srv.days[1] || srv.days[2] || srv.days[3] || srv.days[4] || srv.days[5];
    if (profile === 'saturday') return srv.days[6];
    if (profile === 'sunday') return srv.days[0];

    // Today in Tallinn timezone
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Tallinn' }));
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const ymd = `${y}${m}${d}`;
    if (srv.removed.has(ymd)) return false;
    if (srv.added.has(ymd)) return true;
    if (ymd < srv.start || ymd > srv.end) return false;
    return srv.days[now.getDay()];
  }

  function getTallinnSecondsNow() {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Tallinn' }));
    return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  }

  function openStopSheet(stopId) {
    const stop = state.stops.get(stopId);
    if (!stop) return;
    state.selectedStopId = stopId;
    renderStops();
    document.getElementById('bottomDock').classList.add('hidden');
    document.getElementById('stopSheet').classList.add('open');

    document.getElementById('sheetStopName').textContent = stop.name;
    document.getElementById('sheetStopCode').textContent = stop.code ? `Код: ${stop.code}` : stop.id;
    document.getElementById('sheetStopMeta').textContent = `${stop.lat.toFixed(5)}, ${stop.lon.toFixed(5)}`;
    document.getElementById('googleMapsLink').href = `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lon}`;

    const routesWrap = document.getElementById('sheetStopRoutes');
    routesWrap.innerHTML = '';
    const sortedRoutes = Array.from(stop.routes).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    sortedRoutes.forEach(line => {
      const routeObj = Array.from(state.routes.values()).find(r => r.short === line);
      const cat = routeObj ? routeObj.cat : getVehicleCategory(line, 3);
      const badge = document.createElement('span');
      badge.className = `route-badge ${cat}`;
      badge.textContent = line;
      badge.title = `Показать маршрут ${line} на карте`;
      badge.onclick = () => highlightLine(line, stopId);
      routesWrap.appendChild(badge);
    });

    renderStopTab();
  }

  function closeStopSheet() {
    state.selectedStopId = null;
    document.getElementById('stopSheet').classList.remove('open');
    document.getElementById('bottomDock').classList.remove('hidden');
    renderStops();
  }

  function renderStopTab() {
    const stop = state.stops.get(state.selectedStopId);
    if (!stop) return;
    const body = document.getElementById('sheetBody');
    const profile = document.getElementById('dayProfileSelect').value;
    const list = (state.stopTimes.get(stop.id) || []).filter(item => isServiceActive(item.serviceId, profile));
    const nowSec = getTallinnSecondsNow();

    if (list.length === 0) {
      body.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:18px;">
        Для полного расписания на день загрузите архив <strong>tallinn.zip</strong> через кнопку 📦 сверху.
      </div>`;
      return;
    }

    if (state.activeTab === 'live') {
      const upcoming = list.filter(x => x.depSec >= nowSec - 60 && x.depSec <= nowSec + 5400).slice(0, 18);
      if (upcoming.length === 0) {
        body.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:16px;">В ближайшие 90 минут отправлений по выбранному профилю нет.</div>`;
        return;
      }
      body.innerHTML = upcoming.map((item, idx) => {
        const r = state.routes.get(item.routeId);
        const line = r ? r.short : item.routeId;
        const cat = r ? r.cat : 'bus';
        const diffMin = Math.max(0, Math.round((item.depSec - nowSec) / 60));
        const eta = diffMin === 0 ? 'Сейчас' : `${diffMin} мин`;
        return `<div class="dep-row ${idx === 0 ? 'next' : ''}" onclick="window._selectShape('${item.shapeId}', '${line}')">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span class="route-badge ${cat}">${line}</span>
            <div style="min-width:0;">
              <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.headsign || (r && r.long) || 'Маршрут ' + line}</div>
              <div style="font-size:11px;color:var(--text-muted);">Отправление: ${secToTime(item.depSec)}</div>
            </div>
          </div>
          <div style="font-weight:800;font-size:14px;color:var(--accent);white-space:nowrap;">${eta}</div>
        </div>`;
      }).join('');
    } else {
      let nextMarked = false;
      body.innerHTML = list.map(item => {
        const r = state.routes.get(item.routeId);
        const line = r ? r.short : item.routeId;
        const cat = r ? r.cat : 'bus';
        const isNext = !nextMarked && item.depSec >= nowSec;
        if (isNext) nextMarked = true;
        return `<div class="dep-row ${isNext ? 'next' : ''}" ${isNext ? 'id="nextScheduleRow"' : ''} onclick="window._selectShape('${item.shapeId}', '${line}')">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span class="route-badge ${cat}">${line}</span>
            <span style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.headsign || (r && r.long) || ''}</span>
          </div>
          <div style="font-weight:700;font-size:13px;">${secToTime(item.depSec)}</div>
        </div>`;
      }).join('');
      const el = document.getElementById('nextScheduleRow');
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  window._selectShape = (shapeId, line) => {
    routeShapeLayer.clearLayers();
    if (shapeId && state.shapes.has(shapeId)) {
      L.polyline(state.shapes.get(shapeId), { color: '#2563eb', weight: 5, opacity: 0.85 }).addTo(routeShapeLayer);
    }
    if (line) {
      state.filterLine = line;
      document.getElementById('clearRouteFilterBtn').style.display = 'inline-flex';
      document.getElementById('clearRouteFilterBtn').textContent = `✕ Линия ${line}`;
      renderStops();
      renderVehicles();
    }
  };

  function highlightLine(line, stopId) {
    const times = state.stopTimes.get(stopId) || [];
    const match = times.find(t => {
      const r = state.routes.get(t.routeId);
      return r && r.short === line && t.shapeId;
    });
    window._selectShape(match ? match.shapeId : null, line);
  }

  // ---------- Live GPS Multi-Channel Racing + GTFS Schedule Fallback ----------
  function parseGpsFeed(text) {
    const res = [];
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      const p = line.split(',');
      if (p.length < 4) continue;
      const typeCode = p[0].trim();
      const lineNum = p[1].trim();
      let lon = parseFloat(p[2]);
      let lat = parseFloat(p[3]);
      if (Math.abs(lon) > 1000) lon /= 1000000;
      if (Math.abs(lat) > 1000) lat /= 1000000;
      if (lat < 59.15 || lat > 59.65 || lon < 24.30 || lon > 25.30) continue;
      const bearing = parseInt(p[5] || '0', 10);
      const vehId = (p[6] || `${typeCode}_${lineNum}_${res.length}`).trim();
      let cat = 'bus';
      if (typeCode === '3') cat = 'tram';
      else if (typeCode === '1') cat = 'trolley';
      else if (/^9[1-9]$/.test(lineNum)) cat = 'night';
      res.push({ id: vehId, cat, line: lineNum, lat, lon, bearing: isNaN(bearing) ? 0 : bearing });
    }
    return res;
  }

  function buildChannels() {
    const target = `https://transport.tallinn.ee/gps.txt?_t=${Date.now()}`;
    const list = [];
    if (window.location.protocol.startsWith('http') && window.location.hostname !== '') {
      list.push({ name: 'Серверный /proxy', url: `/proxy?url=${encodeURIComponent(target)}`, parse: parseGpsFeed });
    }
    if (state.customProxy) {
      list.push({ name: 'Свой прокси', url: `${state.customProxy}${encodeURIComponent(target)}`, parse: parseGpsFeed });
    }
    list.push({ name: 'Локальный Python (127.0.0.1:8080)', url: `http://127.0.0.1:8080/?url=${encodeURIComponent(target)}`, parse: parseGpsFeed });
    list.push({ name: 'Прямой transport.tallinn.ee', url: target, parse: parseGpsFeed });
    list.push({
      name: 'AllOrigins JSON',
      url: `https://api.allorigins.win/get?url=${encodeURIComponent(target)}`,
      parse: (txt) => parseGpsFeed(JSON.parse(txt).contents || '')
    });
    list.push({ name: 'CorsProxy.io', url: `https://corsproxy.io/?url=${encodeURIComponent(target)}`, parse: parseGpsFeed });
    list.push({ name: 'CodeTabs Proxy', url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(target)}`, parse: parseGpsFeed });
    return list;
  }

  async function fetchChannel(ch) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const t0 = performance.now();
    try {
      const resp = await fetch(ch.url, { signal: ctrl.signal, cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const txt = await resp.text();
      const vehs = ch.parse(txt);
      if (!vehs.length) throw new Error('0 машин');
      const ms = Math.round(performance.now() - t0);
      state.channelStatus[ch.name] = { ok: true, count: vehs.length, ms };
      return { ch, vehs };
    } catch (e) {
      state.channelStatus[ch.name] = { ok: false, err: e.message || 'Ошибка' };
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  function simulateFromSchedule() {
    if (state.shapes.size === 0) return [];
    const nowSec = getTallinnSecondsNow();
    const out = [];
    let idx = 0;
    state.routes.forEach((route) => {
      if (out.length >= 90) return;
      // Find a shape associated with this route from stopTimes
      let shapePts = null;
      for (const arr of state.stopTimes.values()) {
        const hit = arr.find(x => x.routeId === route.id && x.shapeId && state.shapes.has(x.shapeId));
        if (hit) { shapePts = state.shapes.get(hit.shapeId); break; }
      }
      if (!shapePts || shapePts.length < 2) return;
      const progress = ((nowSec + idx * 137) % 1800) / 1800;
      const posF = progress * (shapePts.length - 1);
      const i0 = Math.floor(posF);
      const i1 = Math.min(shapePts.length - 1, i0 + 1);
      const frac = posF - i0;
      const lat = shapePts[i0][0] + (shapePts[i1][0] - shapePts[i0][0]) * frac;
      const lon = shapePts[i0][1] + (shapePts[i1][1] - shapePts[i0][1]) * frac;
      out.push({ id: `sched_${route.id}`, cat: route.cat, line: route.short, lat, lon, bearing: 0 });
      idx++;
    });
    return out;
  }

  async function pollGps() {
    if (state.mode === 'schedule') {
      const vehs = simulateFromSchedule();
      applyVehicles(vehs, 'sched', `GTFS: ${vehs.length}`);
      return;
    }

    const channels = buildChannels();
    try {
      let winner;
      if (state.workingProxy) {
        const current = channels.find(c => c.name === state.workingProxy);
        if (current) {
          try { winner = await fetchChannel(current); }
          catch { state.workingProxy = null; }
        }
      }
      if (!winner) {
        winner = await Promise.any(channels.map(c => fetchChannel(c)));
        state.workingProxy = winner.ch.name;
      }
      applyVehicles(winner.vehs, 'live', `Live: ${winner.vehs.length}`);
    } catch {
      const schedVehs = simulateFromSchedule();
      if (schedVehs.length > 0) {
        applyVehicles(schedVehs, 'sched', `GTFS: ${schedVehs.length}`);
      } else {
        setGpsBadge('err', 'Нет GPS');
      }
    }
    renderChannelDiagnostics();
  }

  function setGpsBadge(kind, text) {
    const dot = document.getElementById('gpsDot');
    dot.className = 'dot ' + kind;
    document.getElementById('gpsStatusText').textContent = text;
  }

  function applyVehicles(list, kind, label) {
    setGpsBadge(kind, label);
    state.vehicles.clear();
    list.forEach(v => state.vehicles.set(v.id, v));
    renderVehicles();
  }

  function renderVehicles() {
    const activeIds = new Set();
    state.vehicles.forEach(v => {
      if (state.filterType !== 'all' && v.cat !== state.filterType) return;
      if (state.filterLine && v.line !== state.filterLine) return;
      activeIds.add(v.id);

      const bg = v.cat === 'tram' ? '#dc2626' : v.cat === 'trolley' ? '#0284c7' : v.cat === 'night' ? '#7c3aed' : '#16a34a';
      const icon = L.divIcon({
        className: 'veh-marker',
        html: `<div class="veh-arrow" style="transform:rotate(${v.bearing}deg)"></div><div class="veh-pill" style="background:${bg}">${v.line}</div>`,
        iconSize: [34, 24],
        iconAnchor: [17, 12]
      });

      if (state.vehicleMarkers.has(v.id)) {
        const m = state.vehicleMarkers.get(v.id);
        m.setLatLng([v.lat, v.lon]);
        m.setIcon(icon);
      } else {
        const m = L.marker([v.lat, v.lon], { icon }).addTo(vehiclesLayer);
        m.on('click', () => window._selectShape(null, v.line));
        state.vehicleMarkers.set(v.id, m);
      }
    });

    state.vehicleMarkers.forEach((m, id) => {
      if (!activeIds.has(id)) {
        vehiclesLayer.removeLayer(m);
        state.vehicleMarkers.delete(id);
      }
    });
  }

  function renderChannelDiagnostics() {
    const box = document.getElementById('channelList');
    box.innerHTML = Object.entries(state.channelStatus).map(([name, st]) => {
      const badge = st.ok
        ? `<span style="color:#16a34a;font-weight:700;">✓ ${st.count} машин (${st.ms} мс)</span>`
        : `<span style="color:#ef4444;font-weight:600;">✕ ${st.err}</span>`;
      return `<div style="display:flex;justify-content:space-between;padding:8px 10px;border-radius:12px;background:rgba(148,163,184,0.12);font-size:12px;">
        <span>${name}</span>${badge}
      </div>`;
    }).join('') || '<div style="color:var(--text-muted);font-size:12px;">Нажмите «Перепроверить GPS» для теста каналов.</div>';
  }

  // ---------- Search ----------
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const clearSearchBtn = document.getElementById('clearSearchBtn');

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    clearSearchBtn.style.display = q ? 'inline' : 'none';
    if (!q) { searchResults.classList.remove('open'); return; }

    const matches = [];
    state.routes.forEach(r => {
      if (r.short.toLowerCase().includes(q) || r.long.toLowerCase().includes(q)) {
        matches.push({ kind: 'route', line: r.short, title: `Маршрут ${r.short}`, sub: r.long, cat: r.cat });
      }
    });
    state.stops.forEach(s => {
      if (s.name.toLowerCase().includes(q) || (s.code && s.code.toLowerCase().includes(q))) {
        matches.push({ kind: 'stop', stop: s, title: s.name, sub: `Линии: ${Array.from(s.routes).join(', ') || '—'}` });
      }
    });

    searchResults.innerHTML = matches.slice(0, 20).map((m, i) => `
      <div class="search-item" data-idx="${i}">
        <div style="min-width:0;">
          <div style="font-weight:600;font-size:13px;">${m.title}</div>
          <div style="font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m.sub}</div>
        </div>
        <span style="font-size:11px;color:var(--accent);font-weight:700;">${m.kind === 'route' ? 'Линия' : 'Остановка'}</span>
      </div>
    `).join('') || '<div style="padding:12px;text-align:center;font-size:12px;color:var(--text-muted);">Ничего не найдено</div>';

    searchResults.querySelectorAll('.search-item').forEach(el => {
      el.onclick = () => {
        const item = matches[+el.dataset.idx];
        searchResults.classList.remove('open');
        if (item.kind === 'stop') {
          map.setView([item.stop.lat, item.stop.lon], 16);
          openStopSheet(item.stop.id);
        } else {
          window._selectShape(null, item.line);
        }
      };
    });
    searchResults.classList.add('open');
  });

  clearSearchBtn.onclick = () => {
    searchInput.value = '';
    clearSearchBtn.style.display = 'none';
    searchResults.classList.remove('open');
  };

  // ---------- UI Event Bindings ----------
  document.getElementById('zoomInBtn').onclick = () => map.zoomIn();
  document.getElementById('zoomOutBtn').onclick = () => map.zoomOut();
  document.getElementById('centerTallinnBtn').onclick = () => map.setView(TALLINN_CENTER, 13);

  document.getElementById('locateBtn').onclick = () => {
    if (!navigator.geolocation) return alert('Геолокация не поддерживается браузером');
    navigator.geolocation.getCurrentPosition(pos => {
      const ll = [pos.coords.latitude, pos.coords.longitude];
      if (!userMarker) {
        userMarker = L.circleMarker(ll, { radius: 8, fillColor: '#3b82f6', color: '#fff', weight: 3, fillOpacity: 1 }).addTo(map);
      } else {
        userMarker.setLatLng(ll);
      }
      map.setView(ll, 15);
    }, () => alert('Не удалось определить местоположение (проверьте разрешения GPS).'));
  };

  document.getElementById('toggleStopsBtn').onclick = (e) => {
    state.showStops = !state.showStops;
    e.currentTarget.classList.toggle('active', state.showStops);
    renderStops();
  };

  document.querySelectorAll('[data-layer]').forEach(btn => {
    btn.onclick = () => {
      const target = btn.dataset.layer;
      if (target === activeLayer) return;
      map.removeLayer(layers[activeLayer]);
      layers[target].addTo(map);
      activeLayer = target;
      document.body.classList.toggle('dark-theme', target === 'dark');
      document.querySelectorAll('[data-layer]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });

  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.onclick = () => {
      state.filterType = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('active', b === btn));
      renderVehicles();
    };
  });

  document.getElementById('clearRouteFilterBtn').onclick = () => {
    state.filterLine = null;
    routeShapeLayer.clearLayers();
    document.getElementById('clearRouteFilterBtn').style.display = 'none';
    renderStops();
    renderVehicles();
  };

  document.getElementById('closeSheetBtn').onclick = closeStopSheet;
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.onclick = () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b === btn));
      renderStopTab();
    };
  });
  document.getElementById('dayProfileSelect').onchange = renderStopTab;

  // Modals
  const gtfsModal = document.getElementById('gtfsModal');
  const gpsModal = document.getElementById('gpsModal');
  document.getElementById('openGtfsBtn').onclick = () => gtfsModal.classList.add('open');
  document.getElementById('closeGtfsModalBtn').onclick = () => gtfsModal.classList.remove('open');
  document.getElementById('gpsStatusBtn').onclick = () => { renderChannelDiagnostics(); gpsModal.classList.add('open'); };
  document.getElementById('closeGpsModalBtn').onclick = () => gpsModal.classList.remove('open');

  // Drag & Drop GTFS Zip
  const dropZone = document.getElementById('dropZone');
  const gtfsFileInput = document.getElementById('gtfsFileInput');
  dropZone.onclick = () => gtfsFileInput.click();
  dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.opacity = '0.8'; };
  dropZone.ondragleave = () => { dropZone.style.opacity = '1'; };
  dropZone.ondrop = async (e) => {
    e.preventDefault();
    dropZone.style.opacity = '1';
    const f = e.dataTransfer.files[0];
    if (f) await parseGtfsZip(await f.arrayBuffer());
  };
  gtfsFileInput.onchange = async (e) => {
    const f = e.target.files[0];
    if (f) await parseGtfsZip(await f.arrayBuffer());
  };

  document.getElementById('fetchOnlineGtfsBtn').onclick = async () => {
    const urls = [
      '/tallinn.zip',
      'https://eu-gtfs.remix.com/tallinn.zip',
      `https://corsproxy.io/?url=${encodeURIComponent('https://eu-gtfs.remix.com/tallinn.zip')}`
    ];
    for (const u of urls) {
      try {
        const r = await fetch(u);
        if (r.ok) {
          await parseGtfsZip(await r.arrayBuffer());
          return;
        }
      } catch {}
    }
    alert('Не удалось скачать архив автоматически (CORS). Выберите локальный файл tallinn.zip.');
  };

  document.getElementById('clearDbBtn').onclick = async () => {
    await clearGtfsCache();
    alert('Кэш GTFS очищен.');
  };

  // GPS Modal Tabs & Proxy Download
  document.getElementById('tabChannelsBtn').onclick = () => {
    document.getElementById('tabChannelsBtn').classList.add('active');
    document.getElementById('tabProxyScriptBtn').classList.remove('active');
    document.getElementById('channelsPane').style.display = 'flex';
    document.getElementById('proxyScriptPane').style.display = 'none';
  };
  document.getElementById('tabProxyScriptBtn').onclick = () => {
    document.getElementById('tabProxyScriptBtn').classList.add('active');
    document.getElementById('tabChannelsBtn').classList.remove('active');
    document.getElementById('proxyScriptPane').style.display = 'flex';
    document.getElementById('channelsPane').style.display = 'none';
  };

  document.getElementById('retryGpsBtn').onclick = () => { state.workingProxy = null; pollGps(); };
  document.getElementById('toggleSimBtn').onclick = (e) => {
    state.mode = state.mode === 'schedule' ? 'auto' : 'schedule';
    e.currentTarget.textContent = state.mode === 'schedule' ? '⚡ Вернуться в Live GPS' : '🕒 Режим: По расписанию GTFS';
    pollGps();
  };
  document.getElementById('saveProxyBtn').onclick = () => {
    state.customProxy = document.getElementById('customProxyInput').value.trim();
    localStorage.setItem('tallinn_custom_proxy', state.customProxy);
    state.workingProxy = null;
    pollGps();
  };
  document.getElementById('downloadProxyBtn').onclick = () => {
    const code = document.getElementById('pythonProxyCode').textContent;
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cors_proxy.py';
    a.click();
  };
  document.getElementById('copyProxyBtn').onclick = () => {
    navigator.clipboard.writeText(document.getElementById('pythonProxyCode').textContent);
    alert('Код cors_proxy.py скопирован!');
  };

  // ---------- Boot Sequence ----------
  (async () => {
    const cached = await loadGtfsCache();
    if (cached && cached.stops && cached.stops.length > 0) {
      state.stops = new Map(cached.stops.map(([k, v]) => [k, { ...v, routes: new Set(v.routes) }]));
      state.routes = new Map(cached.routes);
      state.shapes = new Map(cached.shapes);
      state.stopTimes = new Map(cached.stopTimes);
      state.services = new Map(cached.services.map(([k, v]) => [k, { ...v, added: new Set(v.added), removed: new Set(v.removed) }]));
      updateGtfsStatusUI(cached.feedTxt);
      renderStops();
    } else {
      loadFallbackStops();
      // Auto-check if tallinn.zip is hosted right beside index.html on a server
      try {
        const res = await fetch('/tallinn.zip');
        if (res.ok) await parseGtfsZip(await res.arrayBuffer());
      } catch {}
    }
    pollGps();
    setInterval(pollGps, 5000);
  })();
})();
</script>
</body>
</html>

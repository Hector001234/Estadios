import React from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  Moon,
  Sparkles,
  Sun,
  Sunset,
  Ticket,
  X,
} from 'lucide-react';
import { AppMode, PalcoData, SeatSelection, SectionData } from '../../data/stadiumData';

export interface TooltipState {
  x: number;
  y: number;
  eyebrow: string;
  title: string;
  status: 'Disponible' | 'Ocupado';
  price: string;
}

export interface ReservationConfirm {
  code: string;
  title: string;
  subtitle: string;
  details: string;
  price: number;
  isVip: boolean;
}

interface OverlayUIProps {
  mode: AppMode;
  timeOfDay: number;
  onChangeTimeOfDay: (val: number) => void;
  selectedSection: SectionData | null;
  selectedSeat: SeatSelection | null;
  activePalcoLevel: 1 | 2;
  onChangePalcoLevel: (level: 1 | 2) => void;
  selectedPalco: PalcoData | null;
  tooltip: TooltipState | null;
  reservation: ReservationConfirm | null;
  onCloseReservation: () => void;
  onGoBack: () => void;
  onGoOverview: () => void;
  onOpenVipPromo: () => void;
  onBackToTicket: () => void;
  onEnterPalcoSelect: () => void;
  onReserveSeat: () => void;
  onReservePalco: () => void;
}

function formatTime(hoursFloat: number): string {
  const h = Math.floor(hoursFloat);
  const m = Math.round((hoursFloat - h) * 60);
  const hh = String(h).padStart(2, '0');
  const mm = String(m === 60 ? 0 : m).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatMXN(amount: number): string {
  return `$${amount.toLocaleString('es-MX')} MXN`;
}

const BarcodeSVG: React.FC<{ dark?: boolean }> = ({ dark = false }) => {
  const bars = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 2, 3, 1, 2];
  let x = 0;
  return (
    <svg width="96" height="36" viewBox="0 0 96 36" className="ticket-barcode" aria-hidden="true">
      {bars.map((w, i) => {
        const rect = (
          <rect
            key={i}
            x={x}
            y={0}
            width={w * 1.4}
            height={36}
            fill={dark ? 'rgba(255,255,255,0.85)' : '#111827'}
          />
        );
        x += w * 1.4 + (i % 2 === 0 ? 1.5 : 2.1);
        return rect;
      })}
    </svg>
  );
};

export const OverlayUI: React.FC<OverlayUIProps> = ({
  mode,
  timeOfDay,
  onChangeTimeOfDay,
  selectedSection,
  selectedSeat,
  activePalcoLevel,
  onChangePalcoLevel,
  selectedPalco,
  tooltip,
  reservation,
  onCloseReservation,
  onGoBack,
  onGoOverview,
  onOpenVipPromo,
  onBackToTicket,
  onEnterPalcoSelect,
  onReserveSeat,
  onReservePalco,
}) => {
  const TimeIcon = timeOfDay >= 19.2 ? Moon : timeOfDay >= 17.4 ? Sunset : Sun;

  return (
    <div className="overlay-root">
      {/* ==================== TOP HUD BAR ==================== */}
      <header className="top-hud">
        <div className="hud-left">
          {mode !== 'overview' ? (
            <button className="pill-btn pill-back" onClick={onGoBack}>
              <ArrowLeft size={16} />
              <span>Regresar</span>
            </button>
          ) : (
            <div className="brand-pill">
              <span className="toluca-badge" aria-hidden="true">T</span>
              <div className="brand-text">
                <strong>ESTADIO NEMESIO DIEZ</strong>
                <span>Diablos Rojos · Toluca</span>
              </div>
            </div>
          )}

          {mode !== 'overview' && (
            <button className="pill-btn pill-ghost" onClick={onGoOverview}>
              Vista aérea
            </button>
          )}

          {mode === 'overview' && (
            <button className="pill-btn pill-vip-shortcut" onClick={onEnterPalcoSelect}>
              <Crown size={15} />
              <span>Palcos VIP</span>
            </button>
          )}
        </div>

        {/* Time-of-Day Slider */}
        <div className="time-slider-pill">
          <div className={`time-icon-badge ${timeOfDay >= 19.2 ? 'night' : timeOfDay >= 17.4 ? 'sunset' : 'day'}`}>
            <TimeIcon size={15} />
          </div>
          <input
            type="range"
            min={6.5}
            max={21.5}
            step={0.1}
            value={timeOfDay}
            onChange={(e) => onChangeTimeOfDay(parseFloat(e.target.value))}
            aria-label="Hora del día"
            className="time-range"
          />
          <span className="time-readout">{formatTime(timeOfDay)} hrs</span>
        </div>
      </header>

      {/* ==================== CONTEXT HINT PILL ==================== */}
      {mode === 'overview' && (
        <div className="hint-banner">
          <span>Haz clic en cualquier tribuna de La Bombonera para acercarte y elegir tu asiento</span>
        </div>
      )}

      {mode === 'section' && selectedSection && (
        <div className="hint-banner">
          <span className="legend-dot available" /> Disponible
          <span className="legend-dot occupied" /> Ocupado
          <span className="hint-sep">•</span>
          <span>
            <strong>Sección {selectedSection.number}</strong> ({selectedSection.name}) — Selecciona una butaca
          </span>
        </div>
      )}

      {/* ==================== FLOATING CURSOR TOOLTIP ==================== */}
      {tooltip && (
        <div
          className="cursor-tooltip"
          style={{
            left: Math.min(tooltip.x + 18, window.innerWidth - 250),
            top: Math.max(tooltip.y - 84, 72),
          }}
        >
          <div className="tooltip-top">
            <span className="tooltip-eyebrow">{tooltip.eyebrow}</span>
            <span className={`tooltip-status ${tooltip.status === 'Disponible' ? 'ok' : 'busy'}`}>
              {tooltip.status}
            </span>
          </div>
          <div className="tooltip-title">{tooltip.title}</div>
          <div className="tooltip-price">{tooltip.price}</div>
        </div>
      )}

      {/* ==================== SEAT FIRST-PERSON VIEW + DIGITAL TICKET ==================== */}
      {mode === 'seat_view' && selectedSeat && (
        <div className="bottom-stage">
          <div className="pov-badge">
            <Eye size={14} />
            <span>Así se ve la cancha desde tu lugar</span>
          </div>

          <div className="ticket-card light">
            <div className="ticket-main">
              <div className="ticket-header">
                <div>
                  <div className="ticket-stadium">ESTADIO NEMESIO DIEZ · TOLUCA, EDO. DE MÉXICO</div>
                  <h2 className="ticket-zone">{selectedSeat.section.name}</h2>
                </div>
                <div className="ticket-price-block">
                  <span className="ticket-price-label">PRECIO</span>
                  <span className="ticket-price">{formatMXN(selectedSeat.price)}</span>
                </div>
              </div>

              <div className="ticket-meta-row">
                <div className="meta-cell">
                  <span className="meta-label">SECCIÓN</span>
                  <span className="meta-val">{selectedSeat.section.number}</span>
                </div>
                <div className="meta-cell">
                  <span className="meta-label">FILA</span>
                  <span className="meta-val">{selectedSeat.rowLabel}</span>
                </div>
                <div className="meta-cell">
                  <span className="meta-label">ASIENTO</span>
                  <span className="meta-val">{selectedSeat.seatNumber}</span>
                </div>
                <div className="meta-cell">
                  <span className="meta-label">ACCESO</span>
                  <span className="meta-val">{selectedSeat.section.gate}</span>
                </div>
                <div className="meta-barcode">
                  <BarcodeSVG />
                </div>
              </div>
            </div>

            <div className="ticket-actions">
              <button className="btn btn-primary" onClick={onReserveSeat}>
                <Ticket size={16} />
                <span>Apartar mi lugar</span>
              </button>
              <button className="btn btn-secondary" onClick={onGoBack}>
                Cambiar asiento
              </button>
              <button className="btn btn-gold" onClick={onOpenVipPromo}>
                <Crown size={16} />
                <span>Subir a palco VIP</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PALCO VIP UPSELL PROMO CARD ==================== */}
      {mode === 'vip_promo' && (
        <div className="bottom-stage">
          <div className="pov-badge">
            <Sparkles size={14} />
            <span>Experiencia exclusiva Estadio Nemesio Diez</span>
          </div>

          <div className="ticket-card vip-dark">
            <div className="ticket-main">
              <div className="ticket-header">
                <div>
                  <div className="ticket-stadium gold-text">LA BOMBONERA · MEJORA TU LUGAR</div>
                  <h2 className="ticket-zone white-text">Palco VIP · Preferente</h2>
                </div>
                <div className="ticket-price-block">
                  <span className="ticket-price-label gold-muted">DESDE</span>
                  <span className="ticket-price gold-text">$3,400 MXN</span>
                  <span className="ticket-price-sub">POR PERSONA</span>
                </div>
              </div>

              <div className="vip-perks-grid">
                <div className="perk-item">
                  <Check size={15} className="perk-check" />
                  <span>Vista privilegiada a metros de la cancha</span>
                </div>
                <div className="perk-item">
                  <Check size={15} className="perk-check" />
                  <span>Catering gourmet y servicio en tu palco</span>
                </div>
                <div className="perk-item">
                  <Check size={15} className="perk-check" />
                  <span>Estacionamiento preferente en edificio Toluca</span>
                </div>
                <div className="perk-item">
                  <Check size={15} className="perk-check" />
                  <span>Acceso exclusivo Club Diablos Rojos</span>
                </div>
              </div>
            </div>

            <div className="ticket-actions">
              <button className="btn btn-gold" onClick={onEnterPalcoSelect}>
                <Crown size={16} />
                <span>Elegir mi palco</span>
              </button>
              <button className="btn btn-dark-outline" onClick={onBackToTicket}>
                Ver mi boleto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PALCO SELECT LEVEL TOGGLE ==================== */}
      {mode === 'palco_select' && (
        <div className="bottom-stage compact">
          <div className="palco-level-switcher">
            <button
              className={`level-btn ${activePalcoLevel === 2 ? 'active' : ''}`}
              onClick={() => onChangePalcoLevel(2)}
            >
              Palcos altos
              <span>Nivel 2</span>
            </button>
            <button
              className={`level-btn ${activePalcoLevel === 1 ? 'active' : ''}`}
              onClick={() => onChangePalcoLevel(1)}
            >
              Palcos bajos
              <span>Nivel 1</span>
            </button>
          </div>
          <div className="palco-subhint">Haz clic en cualquier palco iluminado para entrar y ver la vista panorámica</div>
        </div>
      )}

      {/* ==================== PALCO FIRST-PERSON VIEW + VIP TICKET ==================== */}
      {mode === 'palco_view' && selectedPalco && (
        <div className="bottom-stage">
          <div className="pov-badge gold-badge">
            <Crown size={14} />
            <span>Así se ve la cancha desde tu palco</span>
          </div>

          <div className="ticket-card vip-dark">
            <div className="ticket-main">
              <div className="ticket-header">
                <div>
                  <div className="ticket-stadium gold-text">ESTADIO NEMESIO DIEZ · TOLUCA</div>
                  <h2 className="ticket-zone white-text">
                    Palco VIP · Nivel {selectedPalco.level}
                  </h2>
                </div>
                <div className="ticket-price-block">
                  <span className="ticket-price-label gold-muted">PRECIO</span>
                  <span className="ticket-price gold-text">{formatMXN(selectedPalco.price)}</span>
                  <span className="ticket-price-sub">POR PERSONA</span>
                </div>
              </div>

              <div className="ticket-meta-row dark-meta">
                <div className="meta-cell">
                  <span className="meta-label">PALCO</span>
                  <span className="meta-val white-text">{selectedPalco.number}</span>
                </div>
                <div className="meta-cell">
                  <span className="meta-label">NIVEL</span>
                  <span className="meta-val white-text">{selectedPalco.level}</span>
                </div>
                <div className="meta-cell">
                  <span className="meta-label">CAPACIDAD</span>
                  <span className="meta-val white-text">{selectedPalco.capacity}</span>
                </div>
                <div className="meta-cell">
                  <span className="meta-label">ACCESO</span>
                  <span className="meta-val white-text">{selectedPalco.access}</span>
                </div>
                <div className="meta-barcode">
                  <BarcodeSVG dark />
                </div>
              </div>
            </div>

            <div className="ticket-actions">
              <button className="btn btn-gold" onClick={onReservePalco}>
                <Crown size={16} />
                <span>Apartar mi palco</span>
              </button>
              <button className="btn btn-dark-outline" onClick={onGoBack}>
                Elegir otro palco
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== RESERVATION CONFIRMATION MODAL ==================== */}
      {reservation && (
        <div className="modal-backdrop" onClick={onCloseReservation}>
          <div
            className={`modal-card ${reservation.isVip ? 'vip-dark' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={onCloseReservation} aria-label="Cerrar">
              <X size={18} />
            </button>
            <div className={`modal-icon ${reservation.isVip ? 'vip' : ''}`}>
              <CheckCircle2 size={36} />
            </div>
            <h3>¡Lugar apartado con éxito!</h3>
            <p className="modal-subtitle">{reservation.title}</p>
            <div className="modal-details-box">
              <div>
                <span>Ubicación</span>
                <strong>{reservation.details}</strong>
              </div>
              <div>
                <span>Código de reserva</span>
                <strong className="mono">{reservation.code}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{formatMXN(reservation.price)}</strong>
              </div>
            </div>
            <button
              className={`btn ${reservation.isVip ? 'btn-gold' : 'btn-primary'} full-width`}
              onClick={onCloseReservation}
            >
              Seguir explorando el Estadio Nemesio Diez
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

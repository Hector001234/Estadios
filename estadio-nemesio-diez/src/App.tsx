import React, { useCallback, useEffect, useState } from 'react';
import { AppMode, PalcoData, SeatSelection, SectionData } from './data/stadiumData';
import { StadiumCanvas } from './components/scene/StadiumCanvas';
import { OverlayUI, ReservationConfirm, TooltipState } from './components/ui/OverlayUI';

function formatMXN(amount: number): string {
  return `$${amount.toLocaleString('es-MX')} MXN`;
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('overview');
  const [timeOfDay, setTimeOfDay] = useState<number>(15.2); // Crisp sunny Toluca afternoon

  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<SectionData | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<SeatSelection | null>(null);

  const [activePalcoLevel, setActivePalcoLevel] = useState<1 | 2>(1);
  const [selectedPalco, setSelectedPalco] = useState<PalcoData | null>(null);

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [reservedKeys, setReservedKeys] = useState<Set<string>>(() => new Set());
  const [reservation, setReservation] = useState<ReservationConfirm | null>(null);

  const handleHoverSection = useCallback((section: SectionData | null, clientX: number, clientY: number) => {
    if (!section) {
      setHoveredSectionId(null);
      setTooltip(null);
      return;
    }
    setHoveredSectionId(section.id);
    setTooltip({
      x: clientX,
      y: clientY,
      eyebrow: section.name.toUpperCase(),
      title: `Sección ${section.number}`,
      status: 'Disponible',
      price: formatMXN(section.price),
    });
  }, []);

  const handleSelectSection = useCallback((section: SectionData) => {
    setSelectedSection(section);
    setSelectedSeat(null);
    setTooltip(null);
    setHoveredSectionId(null);
    setMode('section');
  }, []);

  const handleHoverSeat = useCallback(
    (
      info: { section: SectionData; rowLabel: string; seatNumber: number; occupied: boolean; price: number } | null,
      clientX: number,
      clientY: number
    ) => {
      if (!info) {
        setTooltip(null);
        return;
      }
      setTooltip({
        x: clientX,
        y: clientY,
        eyebrow: info.section.name.toUpperCase(),
        title: `Sección ${info.section.number} · Fila ${info.rowLabel} · Asiento ${info.seatNumber}`,
        status: info.occupied ? 'Ocupado' : 'Disponible',
        price: formatMXN(info.price),
      });
    },
    []
  );

  const handleSelectSeat = useCallback((seat: SeatSelection) => {
    setSelectedSeat(seat);
    setTooltip(null);
    setMode('seat_view');
  }, []);

  const handleHoverPalco = useCallback((palco: PalcoData | null, clientX: number, clientY: number) => {
    if (!palco) {
      setTooltip(null);
      return;
    }
    setTooltip({
      x: clientX,
      y: clientY,
      eyebrow: `PALCO VIP · ${palco.side === 'south' ? 'PREFERENTE' : 'SOMBRA'}`,
      title: `Palco ${palco.number} · Nivel ${palco.level}`,
      status: palco.available ? 'Disponible' : 'Ocupado',
      price: formatMXN(palco.price),
    });
  }, []);

  const handleSelectPalco = useCallback((palco: PalcoData) => {
    setSelectedPalco(palco);
    setTooltip(null);
    setMode('palco_view');
  }, []);

  const handleGoBack = useCallback(() => {
    setTooltip(null);
    if (mode === 'seat_view') {
      setMode('section');
    } else if (mode === 'vip_promo') {
      setMode('seat_view');
    } else if (mode === 'palco_view') {
      setMode('palco_select');
    } else if (mode === 'palco_select') {
      if (selectedSeat) {
        setMode('seat_view');
      } else {
        setMode('overview');
      }
    } else {
      setMode('overview');
      setSelectedSection(null);
      setSelectedSeat(null);
    }
  }, [mode, selectedSeat]);

  const handleGoOverview = useCallback(() => {
    setTooltip(null);
    setMode('overview');
    setSelectedSection(null);
    setSelectedSeat(null);
    setSelectedPalco(null);
  }, []);

  const handleReserveSeat = useCallback(() => {
    if (!selectedSeat) return;
    const key = `${selectedSeat.section.id}-${selectedSeat.rowLabel}-${selectedSeat.seatNumber}`;
    setReservedKeys((prev) => new Set(prev).add(key));
    const code = `TOL-${selectedSeat.section.number}${selectedSeat.rowLabel}${selectedSeat.seatNumber}-${Math.floor(1000 + Math.random() * 9000)}`;
    setReservation({
      code,
      title: `Estadio Nemesio Diez · ${selectedSeat.section.name}`,
      subtitle: 'Boleto Digital Deportivo Toluca FC',
      details: `Sección ${selectedSeat.section.number} · Fila ${selectedSeat.rowLabel} · Asiento ${selectedSeat.seatNumber}`,
      price: selectedSeat.price,
      isVip: false,
    });
  }, [selectedSeat]);

  const handleReservePalco = useCallback(() => {
    if (!selectedPalco) return;
    const code = `VIP-TOL-N${selectedPalco.level}P${selectedPalco.number}-${Math.floor(1000 + Math.random() * 9000)}`;
    setReservation({
      code,
      title: `Palco VIP ${selectedPalco.number} · Nivel ${selectedPalco.level}`,
      subtitle: 'Acceso Club Diablos Rojos',
      details: `Palco ${selectedPalco.number} · Nivel ${selectedPalco.level} · ${selectedPalco.access}`,
      price: selectedPalco.price,
      isVip: true,
    });
  }, [selectedPalco]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (reservation) {
          setReservation(null);
        } else if (mode !== 'overview') {
          handleGoBack();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, reservation, handleGoBack]);

  return (
    <main className="app-shell">
      <StadiumCanvas
        mode={mode}
        timeOfDay={timeOfDay}
        hoveredSectionId={hoveredSectionId}
        selectedSection={selectedSection}
        selectedSeat={selectedSeat}
        activePalcoLevel={activePalcoLevel}
        selectedPalco={selectedPalco}
        reservedKeys={reservedKeys}
        onHoverSection={handleHoverSection}
        onSelectSection={handleSelectSection}
        onHoverSeat={handleHoverSeat}
        onSelectSeat={handleSelectSeat}
        onHoverPalco={handleHoverPalco}
        onSelectPalco={handleSelectPalco}
      />

      <OverlayUI
        mode={mode}
        timeOfDay={timeOfDay}
        onChangeTimeOfDay={setTimeOfDay}
        selectedSection={selectedSection}
        selectedSeat={selectedSeat}
        activePalcoLevel={activePalcoLevel}
        onChangePalcoLevel={setActivePalcoLevel}
        selectedPalco={selectedPalco}
        tooltip={tooltip}
        reservation={reservation}
        onCloseReservation={() => setReservation(null)}
        onGoBack={handleGoBack}
        onGoOverview={handleGoOverview}
        onOpenVipPromo={() => setMode('vip_promo')}
        onBackToTicket={() => setMode('seat_view')}
        onEnterPalcoSelect={() => {
          setTooltip(null);
          setMode('palco_select');
        }}
        onReserveSeat={handleReserveSeat}
        onReservePalco={handleReservePalco}
      />
    </main>
  );
};

export default App;

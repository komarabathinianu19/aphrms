import { useEffect, useState } from 'react';
import { useStore } from '../../state/store';
import { Icon } from './Icon';

export function TopBar() {
  const panel = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  const setPresenting = useStore((s) => s.setPresenting);
  const setPage = useStore((s) => s.setPage);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      setIsFullscreen(Boolean(e.detail?.fullscreen));
    };
    window.addEventListener('status3dFullscreen', handler);
    return () => window.removeEventListener('status3dFullscreen', handler);
  }, []);

  const toggleFullscreen = () => {
    window.dispatchEvent(new CustomEvent('toggle3dFullscreen'));
  };

  return (
    <header className="topbar ui">
      <div className="title">
        <img className="logo-img top" src={`${import.meta.env.BASE_URL}logo.png`} alt="The Celebrity Valley" />
        <span>Farm Layout</span>
      </div>
      <div className="top-actions">
        <button className={'icon-btn' + (panel === 'search' ? ' on' : '')} aria-label="Search plot" onClick={() => setPanel('search')}><Icon name="search" /></button>
        <button className={'icon-btn' + (panel === 'layers' ? ' on' : '')} aria-label="Layers" onClick={() => setPanel('layers')}><Icon name="layers" /></button>
        <button className="icon-btn" aria-label="Connectivity map" title="Connectivity map" onClick={() => setPage('connectivity')}><Icon name="route" /></button>
        <button className="icon-btn hide-sm" aria-label="Presentation mode" onClick={() => setPresenting(true)}><Icon name="play" /></button>
        <button className={'icon-btn' + (panel === 'info' ? ' on' : '')} aria-label="Project information" onClick={() => setPanel('info')}><Icon name="info" /></button>
        <button
          className={'icon-btn' + (isFullscreen ? ' on' : '')}
          aria-label={isFullscreen ? 'Exit full screen view' : 'Full screen view'}
          title={isFullscreen ? 'Exit full screen (Esc)' : 'Full screen view'}
          onClick={toggleFullscreen}
        >
          <Icon name={isFullscreen ? 'exitFullscreen' : 'fullscreen'} />
        </button>
      </div>
    </header>
  );
}

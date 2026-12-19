import { useStore } from '../../state/store';

export function PresentationOverlay() {
  const caption = useStore((s) => s.caption);
  const set = useStore((s) => s.setPresenting);
  return (
    <>
      <div className="pcap ui" key={caption}><span><img className="logo-img cap" src={`${import.meta.env.BASE_URL}logo.png`} alt="The Celebrity Valley" /></span><b>{caption}</b></div>
      <button className="btn exit ui" onClick={() => set(false)}>EXIT PRESENTATION</button>
    </>
  );
}

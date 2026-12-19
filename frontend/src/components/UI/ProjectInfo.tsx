import { disclaimer, meta, NA, project } from '../../data/project';
import { useStore } from '../../state/store';
import { fmt } from '../../utils/format';
import { SQFT_PER_ACRE } from '../../utils/coordinates';
import { Icon } from './Icon';

export function ProjectInfo() {
  const setPanel = useStore((s) => s.setPanel);
  const c = { layout: meta.boundaryAreaSqFt / SQFT_PER_ACRE, road: meta.roadAreaSqFt / SQFT_PER_ACRE, plotted: meta.plottedAreaSqFt / SQFT_PER_ACRE };
  const pct = (a: number, b: number) => `${a - b >= 0 ? '+' : ''}${(((a - b) / b) * 100).toFixed(1)}%`;
  const rows: [string, string][] = [
    ['Project', project.name], ['Layout type', project.type], ['Location', project.location], ['Survey numbers', project.surveyNumbers], ['Promoter', project.promoter],
    ['Total layout area', project.totalLayoutArea], ['Number of plots', fmt(project.plotCount)], ['Road area', project.roadArea], ['Open area (park)', project.parkArea],
    ['Club house parcel', project.clubArea], ['Total plotted area', project.totalPlottedArea], ['North', project.north],
  ];
  return (
    <div className="card info ui" role="dialog" aria-label="Project information">
      <div className="hd"><h3>PROJECT INFORMATION</h3><button className="icon-btn sm" aria-label="Close" onClick={() => setPanel('info')}><Icon name="close" size={16} /></button></div>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={v === NA ? 'na' : ''}>{v}</dd></div>)}</dl>
      <h4>Geometry check (reconstruction vs. printed totals)</h4>
      <table>
        <thead><tr><th></th><th>Printed</th><th>3D model</th><th>Δ</th></tr></thead>
        <tbody>
          <tr><td>Layout</td><td>{project.statedAcres.layout.toFixed(2)} ac</td><td>{c.layout.toFixed(2)} ac</td><td>{pct(c.layout, project.statedAcres.layout)}</td></tr>
          <tr><td>Roads</td><td>{project.statedAcres.road.toFixed(2)} ac</td><td>{c.road.toFixed(2)} ac</td><td>{pct(c.road, project.statedAcres.road)}</td></tr>
          <tr><td>Plotted</td><td>{project.statedAcres.plotted.toFixed(2)} ac</td><td>{c.plotted.toFixed(2)} ac</td><td>{pct(c.plotted, project.statedAcres.plotted)}</td></tr>
        </tbody>
      </table>
      <p className="note">{project.scaleNote}</p>
      <p className="note">Entrance positions are inferred where the proposed 60′ road meets the existing road; the source does not draw a gate, sign or landscaping — those are presentation elements. Plot areas / dimensions / facing are measured from the geometry; the sheet prints dimensions only.</p>
      <p className="disclaimer">{disclaimer}</p>
      <a className="link" href={import.meta.env.BASE_URL + 'source/original-layout.pdf'} target="_blank" rel="noreferrer">Open original layout PDF ↗</a>
    </div>
  );
}

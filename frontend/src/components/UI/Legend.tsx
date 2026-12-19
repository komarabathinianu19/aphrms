const ROWS: [string, string][] = [
  ['#7db84e', 'Plot (green tones are decorative; status not in source)'], ['#3f9ce0', 'Available'], ['#e0a23a', 'Reserved'], ['#c5554a', 'Sold'],
  ['#7a7b80', "60' wide road"], ['#5d5f63', "30' wide road"], ['#a9a59c', 'Existing road'],
  ['#8fbf6a', 'Open park'], ['#c9cf9a', 'Club house parcel'], ['#e2b04e', 'Project boundary'],
];
export function Legend() {
  return (
    <div className="legend">
      <h3>LEGEND</h3>
      {ROWS.map(([c, l]) => <div key={l}><i style={{ background: c }} />{l}</div>)}
    </div>
  );
}

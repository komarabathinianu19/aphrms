import { Ground } from './Ground';
import { Boundary } from './Boundary';
import { RoadLayer } from './RoadLayer';
import { PlotLayer } from './PlotLayer';
import { PlotLabels } from './PlotLabels';
import { LandscapeLayer } from './LandscapeLayer';
import { ClubHouse } from './ClubHouse';
import { Entrance } from './Entrance';
import { ConnectivityRoad } from './ConnectivityRoad';
import { SourceOverlay } from './SourceOverlay';
import { Lighting } from './Lighting';
import { CameraControls } from '../Camera/CameraControls';
import { Presentation } from '../Camera/Presentation';
import type { SceneData } from '../../utils/sceneData';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useStore } from '../../state/store';

/** Whole 3D scene. Everything here is derived from src/data (which is derived from the source PDF). */
export function MasterPlan({ data, mobile }: { data: SceneData; mobile: boolean }) {
  const { invalidate } = useThree();
  const page = useStore((s) => s.page);
  // any UI state change => render a frame (the canvas runs frameloop="demand" to save battery)
  useEffect(() => useStore.subscribe(() => invalidate()), [invalidate]);
  return (
    <>
      <Lighting mobile={mobile} />
      <Ground />
      <SourceOverlay />
      <RoadLayer data={data} />
      <PlotLayer data={data} />
      <PlotLabels />
      <Boundary />
      <LandscapeLayer data={data} />
      <ClubHouse />
      <Entrance />
      {page === 'connectivity' && <ConnectivityRoad />}
      <CameraControls />
      <Presentation />
    </>
  );
}

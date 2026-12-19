import type { CamState } from '../../utils/cameraPresets';

/** Imperative handle registered by <CameraControls/> so other scene components (presentation) can drive the camera. */
export const cameraApi: {
  read: () => CamState;
  apply: (s: CamState) => void;
  cancel: () => void;
  setEnabled: (v: boolean) => void;
} = {
  read: () => { throw new Error('camera not ready'); },
  apply: () => {},
  cancel: () => {},
  setEnabled: () => {},
};

/** "Add to home screen", for agents and customers alike. Shows only where the app can still be installed. */
import { useState } from 'react';
import { HiOutlineDevicePhoneMobile } from 'react-icons/hi2';
import { install, useInstall } from '../pwa';
import { Button, Row, Sheet } from './controls';

export default function InstallRow() {
  const installable = useInstall();
  const [showSteps, setShowSteps] = useState(false);

  return (
    <>
      {installable && (
        <Row left={<HiOutlineDevicePhoneMobile size={22} />} title="Add to home screen"
          onClick={() => (installable === 'prompt' ? install() : setShowSteps(true))} />
      )}
      {showSteps && (
        <Sheet label="Add to home screen" onClose={() => setShowSteps(false)}>
          {(close) => (
            <>
              <h2 className="center">Add to home screen</h2>
              <p className="muted center">In Safari, tap the Share button, then “Add to Home Screen”.</p>
              <div className="stack"><Button title="OK" onClick={() => close()} /></div>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}


(() => {
  // Prevent duplicate initialization
  if (window.__layeredCaseInitialized) return;
  window.__layeredCaseInitialized = true;

  // ======================================
  // LAYEREDCASE - PREMIUM 3D VIEWER
  // ======================================

  async function initializeViewer() {

    const viewer = document.querySelector('#layered-viewer');

    if (!viewer) {
      console.error('LayeredCase model viewer not found.');
      return;
    }

    // Wait until model-viewer is ready
    await customElements.whenDefined('model-viewer');

    // ======================================
    // STATUS
    // ======================================

    const infoText = document.querySelector('.control-box p');

    function showStatus(message) {
      if (infoText) infoText.textContent = message;
      console.log('LayeredCase:', message);
    }

    // ======================================
    // 1. LOADING PROGRESS BAR
    // ======================================

    const onProgress = (event) => {
      const progressBar =
        event.target.querySelector('.progress-bar');

      const updatingBar =
        event.target.querySelector('.update-bar');

      if (!progressBar || !updatingBar) return;

      updatingBar.style.width =
        `${event.detail.totalProgress * 100}%`;

      if (event.detail.totalProgress === 1) {
        progressBar.classList.add('hide');
      } else {
        progressBar.classList.remove('hide');
      }
    };

    viewer.addEventListener('progress', onProgress);

    // ======================================
    // 2. MODEL LOADED
    // ======================================

    let initialOrbit = null;
    let initialTarget = null;
    let initialFOV = null;

    let currentAnimation = null;

    function reportModel() {
      initialOrbit = viewer.getCameraOrbit();
      initialTarget = viewer.getCameraTarget();
      initialFOV = viewer.getFieldOfView();

      const animations = viewer.availableAnimations || [];
      const variants = viewer.availableVariants || [];

      console.log('MODEL LOADED');
      console.log('Available animations:', animations);
      console.log('Available variants:', variants);

      showStatus(
        `Model loaded. ${animations.length} animations found.`
      );

      if (animations.length === 0) {
        console.warn('No animation clips detected in this GLB.');
      }
    }

    viewer.addEventListener('load', reportModel, { once: true });

    viewer.addEventListener('error', (event) => {
      console.error('Model loading error:', event);
      showStatus('Unable to load the GLB model.');
    });

    // Handle a model that loaded before initialization
    if (viewer.loaded) {
      reportModel();
    }

    // ======================================
    // 3. CAMERA PRESETS
    // ======================================

    function setCamera(theta, phi) {
      const orbit = viewer.getCameraOrbit();

      viewer.cameraOrbit =
        `${theta}deg ${phi}deg ${orbit.radius}m`;

      showStatus('Camera view changed.');
    }

    document.querySelectorAll('[data-camera]').forEach(button => {

      button.addEventListener('click', () => {

        const camera = button.dataset.camera;

        if (camera === 'front') {
          setCamera(0, 75);
        } else if (camera === 'side') {
          setCamera(90, 75);
        } else if (camera === 'top') {
          setCamera(0, 5);
        }

        document.querySelectorAll('[data-camera]')
          .forEach(btn => btn.classList.remove('active'));

        document.querySelectorAll(
          `[data-camera="${camera}"]`
        ).forEach(btn => btn.classList.add('active'));

      });

    });

    // ======================================
    // 4. MATERIAL VARIANTS
    // ======================================

    document.querySelectorAll('[data-variant]').forEach(button => {

      button.addEventListener('click', () => {

        const variant = button.dataset.variant;
        const variants = viewer.availableVariants || [];

        if (!viewer.loaded) {
          showStatus('Please wait for the model to load.');
          return;
        }

        if (variants.includes(variant)) {

          viewer.variantName = variant;

          document.querySelectorAll('[data-variant]')
            .forEach(btn => btn.classList.remove('active'));

          button.classList.add('active');

          showStatus(`Material ${variant} selected.`);

        } else {

          console.warn('Available variants:', variants);

          showStatus(
            `Variant "${variant}" not found. Available: ${variants.join(', ') || 'None'}`
          );

        }

      });

    });

    // ======================================
    // 5. FIVE ORIGINAL ANIMATIONS
    // DO NOT RENAME BLENDER ACTIONS
    // ======================================

    const originalAnimationNames = [
      'final case (2)Action',
      'Default(889E99AE-0AB3-41F7-94AD-C0763216007D)Action',
      'Default(D193EACB-36FE-4C58-BB6F-6FAC8BE25E3D)Action',
      'Default(2D35AE0E-69B7-4562-B164-57ED8331C9AC)Action.001',
      'Default(AEC6DBB1-9EF2-4285-80D3-A1C9D5C32E6D)Action'
    ];

    document.querySelectorAll('[data-animation]')
      .forEach((button, index) => {

        button.addEventListener('click', () => {

          if (!viewer.loaded) {
            showStatus('Please wait for the model to load.');
            return;
          }

          const animations = viewer.availableAnimations || [];

          if (!animations.length) {
            showStatus('No animations detected in the GLB.');
            console.warn(
              'Check GLB export. Expected animations:',
              originalAnimationNames
            );
            return;
          }

          const requestedName = originalAnimationNames[index];

          // Match exact original name first
          let animation = animations.find(
            name => name === requestedName
          );

          // Use actual GLB list order if the exporter
          // has changed a name
          if (!animation) {
            animation = animations[index];
          }

          if (!animation) {
            showStatus(`Animation ${index + 1} unavailable.`);
            return;
          }

          viewer.pause();

          viewer.animationName = animation;
          viewer.currentTime = 0;
          viewer.play();

          currentAnimation = animation;

          document.querySelectorAll('[data-animation]')
            .forEach(btn => btn.classList.remove('active'));

          button.classList.add('active');

          showStatus(`Playing: ${animation}`);

          console.log('Playing animation:', animation);

        });

      });

    // ======================================
    // 6. PLAY / PAUSE
    // ======================================

    const playButton =
      document.querySelector('#play-animation');

    const pauseButton =
      document.querySelector('#pause-animation');

    if (playButton) {
      playButton.addEventListener('click', () => {

        if (!currentAnimation && !viewer.animationName) {
          showStatus('Select an animation first.');
          return;
        }

        viewer.play();
        showStatus('Animation playing.');

      });
    }

    if (pauseButton) {
      pauseButton.addEventListener('click', () => {

        viewer.pause();
        showStatus('Animation paused.');

      });
    }

    // ======================================
    // 7. AUTO ROTATE
    // ======================================

    const rotateButton =
      document.querySelector('#rotate-button');

    if (rotateButton) {

      rotateButton.addEventListener('click', () => {

        const rotating =
          viewer.hasAttribute('auto-rotate');

        if (rotating) {

          viewer.removeAttribute('auto-rotate');
          rotateButton.classList.remove('active');

          showStatus('Auto rotation stopped.');

        } else {

          viewer.setAttribute('auto-rotate', '');
          rotateButton.classList.add('active');

          showStatus('Auto rotation enabled.');

        }

      });

    }

    // ======================================
    // 8. ZOOM IN / OUT
    // ======================================

    function changeZoom(factor) {

      const orbit = viewer.getCameraOrbit();

      const newRadius = Math.max(
        0.1,
        Math.min(orbit.radius * factor, 1000)
      );

      viewer.cameraOrbit =
        `${orbit.theta}rad ${orbit.phi}rad ${newRadius}m`;

    }

    const zoomIn = document.querySelector('#zoom-in');
    const zoomOut = document.querySelector('#zoom-out');

    if (zoomIn) {
      zoomIn.addEventListener('click', () => {
        changeZoom(0.85);
        showStatus('Zoomed in.');
      });
    }

    if (zoomOut) {
      zoomOut.addEventListener('click', () => {
        changeZoom(1.15);
        showStatus('Zoomed out.');
      });
    }

    // ======================================
    // 9. RESET VIEW
    // ======================================

    const resetButton =
      document.querySelector('#reset-view');

    if (resetButton) {

      resetButton.addEventListener('click', () => {

        if (initialOrbit) {
          viewer.cameraOrbit =
            `${initialOrbit.theta}rad ${initialOrbit.phi}rad ${initialOrbit.radius}m`;
        }

        if (initialTarget) {
          viewer.cameraTarget =
            `${initialTarget.x}m ${initialTarget.y}m ${initialTarget.z}m`;
        } else {
          viewer.cameraTarget = 'auto';
        }

        if (initialFOV !== null) {
          viewer.fieldOfView = `${initialFOV}deg`;
        }

        viewer.setAttribute('auto-rotate', '');

        if (rotateButton) {
          rotateButton.classList.add('active');
        }

        showStatus('Camera view reset.');

      });

    }

    // ======================================
    // 10. MOBILE AR
    // ======================================

    // The model-viewer AR button handles activation
    // automatically through slot="ar-button".

    const arButton =
      document.querySelector('#ar-button');

    if (arButton) {
      console.log('Mobile AR button connected.');
    }

    // ======================================
    // 11. INTERACTIVE HOTSPOTS
    // ======================================

    document.querySelectorAll('.Hotspot').forEach(hotspot => {

      hotspot.addEventListener('click', () => {

        const annotation =
          hotspot.querySelector('.HotspotAnnotation');

        if (annotation) {
          showStatus(annotation.textContent);
        }

      });

    });

    // ======================================
    // INITIALIZATION COMPLETE
    // ======================================

    console.log('LayeredCase Premium Viewer initialized.');

  }

  // ======================================
  // START
  // ======================================

  if (document.readyState === 'loading') {

    document.addEventListener(
      'DOMContentLoaded',
      initializeViewer,
      { once: true }
    );

  } else {

    initializeViewer();

  }

})();

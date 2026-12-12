import { createRoot } from '@wordpress/element';

import './dashboard.scss';
import App from './Components/App';
import { dashboardInfo } from './utils/data';

// Reads the JSON printed on the container, renders into it, then removes the attribute.
document.addEventListener('DOMContentLoaded', () => {
    const dashboardEl = document.getElementById('bpgpbDashboard');
    if (!dashboardEl) {
        return;
    }

    let info = {};
    try {
        info = JSON.parse(dashboardEl.dataset.info || '{}');
    } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Gallery for Google Photos: Invalid data JSON', e);
    }

    createRoot(dashboardEl).render(<App {...dashboardInfo(info)} />);
    dashboardEl.removeAttribute('data-info');
});

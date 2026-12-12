import { createRoot } from '@wordpress/element';

import './dashboard.scss';
import App from './Components/App';
import { dashboardInfo } from './utils/data';

document.addEventListener('DOMContentLoaded', () => {
    const dashboardEl = document.getElementById('bpgpbDashboard');
    if (!dashboardEl) {
        return;
    }

    const info = JSON.parse(dashboardEl.dataset.info);
    createRoot(dashboardEl).render(<App {...dashboardInfo(info)} />);
    dashboardEl.removeAttribute('data-info');
});

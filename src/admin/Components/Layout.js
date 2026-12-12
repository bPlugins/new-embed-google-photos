import { Outlet, Link, useLocation } from 'react-router-dom';
import { __ } from '@wordpress/i18n';

// The free variant: no plan flag in this bundle.
import Header from '../../../../bpl-tools/Admin/Header/Free';
import { docsUrl } from '../utils/data';

const navigation = () => [
    { name: __('Welcome', 'embed-google-photos'), href: '/welcome' },
    { name: __('Demos', 'embed-google-photos'), href: '/demos' },
    { name: __('Documentation', 'embed-google-photos'), href: docsUrl, external: true },
    { name: __('Pricing', 'embed-google-photos'), href: '/pricing' },
    { name: __('Feature Comparison', 'embed-google-photos'), href: '/feature-comparison' }
];

const Layout = (props) => {
    const location = useLocation();

    return <div className='bPlDashboard'>
        <Header {...props}>
            <nav className='bPlDashboardNav'>
                {navigation()
                    .map((item, index) => item.external
                        ? <a
                            key={index}
                            href={item.href}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='navLink'
                        >
                            {item.name}
                        </a>
                        : <Link
                            key={index}
                            to={item.href}
                            className={`navLink ${location.pathname === item.href ? 'active' : ''}`}
                        >
                            {item.name}
                        </Link>)}
            </nav>
        </Header>

        <main className='bPlDashboardMain'>
            <Outlet />
        </main>
    </div>;
};
export default Layout;

import { Link } from 'react-router';
import { Empty } from '../components/PageState';

export function NotFound() {
  return (
    <div className="panel">
      <Empty title="There's no page at this address">
        <Link to="/" className="link">
          Go to the dashboard
        </Link>
      </Empty>
    </div>
  );
}

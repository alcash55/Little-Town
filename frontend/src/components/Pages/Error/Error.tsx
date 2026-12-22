import { RouteFailure } from '../../RouteFailure/RouteFailure';

const Error = (): React.JSX.Element => {
  return <RouteFailure kind="not-found" />;
};

export default Error;

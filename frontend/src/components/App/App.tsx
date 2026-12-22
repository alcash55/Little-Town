import { RouterProvider } from 'react-router-dom';
import { Routes } from '../Routes/Routes';

export function App(): React.JSX.Element {
  return <RouterProvider router={Routes} />;
}

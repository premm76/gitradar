import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('@react-three/fiber', () => ({
  Canvas: () => <div data-testid="radar-canvas" />,
  useFrame: () => {},
}));

test('renders GitHub profile scan console', () => {
  render(<App />);
  expect(screen.getByText(/scan your/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/github username/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /run scan/i })).toBeInTheDocument();
});

import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../__test-utils__';
import Message from './Message';

describe('Message', () => {
  it('renders a plain message', () => {
    const message = { message: 'Hello world' };
    renderWithProviders(<Message message={message} />);

    expect(screen.getByText('Hello world')).toBeInTheDocument();
  });

  it('renders the message container', () => {
    const message = { message: 'Test message' };
    const { container } = renderWithProviders(<Message message={message} />);

    expect(container.querySelector('.message')).toBeInTheDocument();
  });

  it('renders a desktop game link as a join button', () => {
    const url = 'cockatrice://joingame?hostname=h&port=4747&roomid=1&gameid=7';
    renderWithProviders(<Message message={{ message: `alice: Join my game (#7): ${url}` }} />);

    expect(screen.getByRole('button', { name: /GameLink\.anchor\.withId/ })).toHaveAttribute('title', url);
    expect(screen.getByText(/Join my game \(#7\):/)).toBeInTheDocument();
  });
});

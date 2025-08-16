import { render, screen } from '@testing-library/react';
import Header from '../Header';

// Mock Next.js Link component
jest.mock('next/link', () => {
  return ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  );
});

describe('Header Component', () => {
  it('should render the header with logo and title', () => {
    render(<Header />);

    expect(screen.getByText('Silicon Valley')).toBeInTheDocument();
    expect(screen.getByText('Crypto Matcher')).toBeInTheDocument();
    expect(
      screen.getByText('Discover your Silicon Valley character')
    ).toBeInTheDocument();
    expect(screen.getByText('🚀')).toBeInTheDocument();
  });

  it('should render navigation links', () => {
    render(<Header />);

    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute(
      'href',
      '/'
    );
    expect(screen.getByRole('link', { name: /demo/i })).toHaveAttribute(
      'href',
      '/demo'
    );
    expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute(
      'href',
      'https://github.com'
    );
  });

  it('should have mobile menu button', () => {
    render(<Header />);

    const mobileMenuButton = screen.getByRole('button');
    expect(mobileMenuButton).toBeInTheDocument();
    expect(mobileMenuButton).toHaveClass('md:hidden');
  });

  it('should apply custom className', () => {
    const { container } = render(<Header className="custom-class" />);

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('should have proper accessibility attributes', () => {
    render(<Header />);

    const header = screen.getByRole('banner');
    expect(header).toBeInTheDocument();

    const navigation = screen.getByRole('navigation');
    expect(navigation).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import Footer from '../Footer';

// Mock Next.js Link component
jest.mock('next/link', () => {
  return ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  );
});

describe('Footer Component', () => {
  it('should render the footer with brand information', () => {
    render(<Footer />);

    expect(
      screen.getByText('Silicon Valley Crypto Matcher')
    ).toBeInTheDocument();
    expect(
      screen.getByText('AI-powered personality matching')
    ).toBeInTheDocument();
    expect(screen.getByText('🚀')).toBeInTheDocument();
  });

  it('should render description text', () => {
    render(<Footer />);

    expect(
      screen.getByText(/Discover which Silicon Valley character matches/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Powered by advanced AI analysis/)
    ).toBeInTheDocument();
  });

  it('should render quick links section', () => {
    render(<Footer />);

    expect(screen.getByText('Quick Links')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute(
      'href',
      '/'
    );
    expect(screen.getByRole('link', { name: /demo/i })).toHaveAttribute(
      'href',
      '/demo'
    );
    expect(screen.getByRole('link', { name: /api status/i })).toHaveAttribute(
      'href',
      '/api/health'
    );
  });

  it('should render resources section', () => {
    render(<Footer />);

    expect(screen.getByText('Resources')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute(
      'href',
      'https://github.com'
    );
    expect(
      screen.getByRole('link', { name: /powered by grok/i })
    ).toHaveAttribute('href', 'https://x.grok.com');
    expect(
      screen.getByRole('link', { name: /built with next.js/i })
    ).toHaveAttribute('href', 'https://nextjs.org');
  });

  it('should render copyright and privacy information', () => {
    render(<Footer />);

    expect(
      screen.getByText(/© 2024 Silicon Valley Crypto Matcher/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Built with ❤️ for the crypto community/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Privacy-first • No login required • Public tweets only/)
    ).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(<Footer className="custom-class" />);

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('should have proper semantic structure', () => {
    render(<Footer />);

    const footer = screen.getByRole('contentinfo');
    expect(footer).toBeInTheDocument();

    const headings = screen.getAllByRole('heading');
    expect(headings.length).toBeGreaterThan(0);
  });

  it('should have external links with proper attributes', () => {
    render(<Footer />);

    const githubLink = screen.getByRole('link', { name: /github/i });
    expect(githubLink).toHaveAttribute('target', '_blank');
    expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer');

    const grokLink = screen.getByRole('link', { name: /powered by grok/i });
    expect(grokLink).toHaveAttribute('target', '_blank');
    expect(grokLink).toHaveAttribute('rel', 'noopener noreferrer');

    const nextjsLink = screen.getByRole('link', {
      name: /built with next.js/i,
    });
    expect(nextjsLink).toHaveAttribute('target', '_blank');
    expect(nextjsLink).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

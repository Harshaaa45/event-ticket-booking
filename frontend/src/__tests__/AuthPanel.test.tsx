import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthPanel } from '../components/AuthPanel.tsx';

describe('AuthPanel', () => {
  it('submits login credentials and toggles password visibility', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthPanel onLogin={onLogin} onRegister={onRegister} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    await user.type(emailInput, 'harshad@example.com');
    await user.type(passwordInput, 'Password@123');
    await user.click(screen.getByRole('button', { name: /sign in to account/i }));

    expect(onLogin).toHaveBeenCalledWith('harshad@example.com', 'Password@123');
    expect(onRegister).not.toHaveBeenCalled();
  });

  it('switches to registration mode and submits name, email, and password', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthPanel onLogin={onLogin} onRegister={onRegister} />);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Harshad Ghadage');
    await user.type(screen.getByLabelText(/email address/i), 'harshad@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret@123');
    await user.click(screen.getByRole('button', { name: /register & continue/i }));

    expect(onRegister).toHaveBeenCalledWith('Harshad Ghadage', 'harshad@example.com', 'Secret@123');
  });

  it('displays server errors in an accessible alert and supports demo account quick-fill', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockRejectedValue(new Error('Invalid email or password'));
    const onRegister = vi.fn();

    render(<AuthPanel onLogin={onLogin} onRegister={onRegister} />);

    await user.click(screen.getByRole('button', { name: /demo admin/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue('admin@eventhub.local');

    await user.click(screen.getByRole('button', { name: /sign in to account/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/invalid email or password/i);
  });
});

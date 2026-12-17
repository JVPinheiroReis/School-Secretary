import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { LoginForm } from './index'

describe('LoginForm', () => {
    it('deve renderizar o formulário de login institucional', () => {
        render(<LoginForm />)

        expect(screen.getByText('Acesso ao Portal')).toBeInTheDocument()
        expect(
            screen.getByText(
                'Insira seu e-mail institucional e senha para acessar a secretaria escolar.',
            ),
        ).toBeInTheDocument()

        expect(screen.getByLabelText('Email')).toBeInTheDocument()
        expect(screen.getByLabelText('Senha')).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: 'Entrar no Portal' }),
        ).toBeInTheDocument()
    })

    it('deve exibir uma mensagem de erro', () => {
        render(<LoginForm error="Invalid credentials" />)
        expect(screen.getByRole('alert')).toHaveTextContent(
            'Invalid credentials',
        )
    })

    it('deve enviar o formulário quando onSubmit for passado', () => {
        const handleSubmit = vi.fn((e) => e.preventDefault())
        render(<LoginForm onSubmit={handleSubmit} />)

        const emailInput = screen.getByLabelText('Email')
        const passwordInput = screen.getByLabelText('Senha')
        const loginButton = screen.getByRole('button', {
            name: 'Entrar no Portal',
        })

        fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
        fireEvent.change(passwordInput, { target: { value: 'password' } })

        fireEvent.click(loginButton)

        expect(handleSubmit).toHaveBeenCalledTimes(1)
    })

    it('deve validar campos com Zod e chamar onValidSubmit quando válidos', async () => {
        const handleValidSubmit = vi.fn()
        render(<LoginForm onValidSubmit={handleValidSubmit} />)

        fireEvent.click(
            screen.getByRole('button', { name: 'Entrar no Portal' }),
        )

        expect(
            await screen.findByText('Informe um endereço de e-mail válido.'),
        ).toBeInTheDocument()
        expect(handleValidSubmit).not.toHaveBeenCalled()

        fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: 'aluno@colegioexemplo.edu.br' },
        })
        fireEvent.change(screen.getByLabelText('Senha'), {
            target: { value: 'senha123' },
        })
        fireEvent.click(
            screen.getByRole('button', { name: 'Entrar no Portal' }),
        )

        await waitFor(() => {
            expect(handleValidSubmit).toHaveBeenCalledWith({
                email: 'aluno@colegioexemplo.edu.br',
                password: 'senha123',
            })
        })
    })
})

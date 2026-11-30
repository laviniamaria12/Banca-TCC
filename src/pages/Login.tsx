import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/Input';
import Button from '../components/Button';
import Alert from '../components/Alert';
import Card from '../components/Card';
import { usuarioService } from '../services/usuarioService';
import { authService, rotaInicial } from '../services/authService';
import type { UsuarioLogado } from '../models/Usuario';

interface LoginProps {
  onLogin: (usuario: UsuarioLogado) => void;
}

interface FormLogin {
  email: string;
  senha: string;
}

type ErrosLogin = Partial<Record<keyof FormLogin, string>>;

export default function Login({ onLogin }: LoginProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormLogin>({ email: '', senha: '' });
  const [erros, setErros] = useState<ErrosLogin>({});
  const [mensagem, setMensagem] = useState<string>('');
  const [carregando, setCarregando] = useState<boolean>(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validar(): boolean {
    const novosErros: ErrosLogin = {};
    if (!form.email.trim()) novosErros.email = 'Informe o e-mail.';
    else if (!form.email.includes('@')) novosErros.email = 'E-mail inválido.';
    if (!form.senha) novosErros.senha = 'Informe a senha.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensagem('');
    if (!validar()) return;
    setCarregando(true);
    try {
      const usuario = await usuarioService.login(form.email.trim(), form.senha);
      if (!usuario) {
        setMensagem('E-mail ou senha incorretos.');
        return;
      }
      authService.salvar(usuario);
      onLogin(usuario);
      navigate(rotaInicial(usuario.perfil));
    } catch {
      setMensagem('Não foi possível conectar à API. Verifique se o JSON Server está rodando.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="container">
      <div className="row justify-content-center mt-5">
        <div className="col-12 col-sm-8 col-md-6 col-lg-4">
          <h2 className="text-center mb-4">BancaTCC</h2>
          <Card title="Entrar">
            {mensagem && <Alert variant="danger">{mensagem}</Alert>}
            <form onSubmit={handleSubmit} noValidate>
              <Input label="E-mail" name="email" type="email" value={form.email} onChange={handleChange} error={erros.email} />
              <Input label="Senha" name="senha" type="password" value={form.senha} onChange={handleChange} error={erros.senha} />
              <div className="d-grid">
                <Button type="submit" disabled={carregando}>
                  {carregando && <span className="spinner-border spinner-border-sm me-2" />}
                  Entrar
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

import Button from './Button';
import Modal from './Modal';

interface ConfirmarExclusaoProps {
  show: boolean;
  nome: string;
  excluindo: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export default function ConfirmarExclusao({ show, nome, excluindo, onConfirmar, onCancelar }: ConfirmarExclusaoProps) {
  return (
    <Modal
      show={show}
      title="Confirmar exclusão"
      onClose={onCancelar}
      footer={
        <>
          <Button variant="secondary" onClick={onCancelar}>Cancelar</Button>
          <Button variant="danger" onClick={onConfirmar} disabled={excluindo}>Excluir</Button>
        </>
      }
    >
      <p className="mb-0">Deseja excluir <strong>{nome}</strong>?</p>
    </Modal>
  );
}

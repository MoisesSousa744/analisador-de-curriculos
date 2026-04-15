document.getElementById('btnAnalisar').addEventListener('click', async () => {
    const vaga = document.getElementById('vaga').value;
    const arquivoInput = document.getElementById('curriculo');
    const resultadoDiv = document.getElementById('resultado');
    const btn = document.getElementById('btnAnalisar');

    // Validação básica
    if (!vaga || arquivoInput.files.length === 0) {
        alert("Por favor, preencha a vaga e envie um currículo!");
        return;
    }

    // Muda o texto do botão para mostrar que está carregando
    btn.innerText = "Analisando com IA... Aguarde";
    btn.disabled = true;

    // Empacotando os dados
    const formData = new FormData();
    formData.append('vaga', vaga);
    formData.append('curriculo', arquivoInput.files[0]);

    try {
        // Disparando a requisição para a nossa API na Vercel
        const response = await fetch('/api/analisar', {
            method: 'POST',
            body: formData
        });

        const dados = await response.json();

        if (response.ok) {
            // Exibindo o resultado na tela
            document.getElementById('classificacaoTitulo').innerText = "Classificação: " + dados.classificacao;
            document.getElementById('pontosFortes').innerText = dados.pontos_fortes.join(', ');
            document.getElementById('pontosFracos').innerText = dados.pontos_fracos.join(', ');
            resultadoDiv.style.display = 'block';
        } else {
            alert("Erro na API: " + (dados.erro || "Desconhecido"));
        }

    } catch (erro) {
        alert("Erro ao conectar com o servidor.");
        console.error(erro);
    } finally {
        // Restaura o botão
        btn.innerText = "Analisar Candidato";
        btn.disabled = false;
    }
});
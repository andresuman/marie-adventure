// Objetos do jogo que viram modelo 3D no lugar da imagem: bloco de pergunta e garrafa.
// Marie e as capivaras continuam em imagem: contracenam o tempo todo, e é o desenho que as torna reconhecíveis.
//
// Cada modelo é criado por objeto do Phaser e devolve { root, update(obj, y, seconds) }: y é a altura do centro do
// sprite acima do chão. Geometrias e materiais são compartilhados entre objetos iguais.
import { Bottle, bottleParts } from './bottle.js';
import { oldBottleParts } from './oldBottle.js';
import { QuestionBlock, questionBlockParts } from './questionBlock.js';

export class Models {
    constructor() {
        this.shared = new Map();
    }

    // Modelo para a textura que o objeto usa, ou null se ele deve continuar como imagem
    create(key) {
        if (key === 'questionBlock') return new QuestionBlock(this._once(key, questionBlockParts));
        if (key === 'bottle') return new Bottle(this._once(key, oldBottleParts));
        if (key === 'bottle2') return new Bottle(this._once(key, bottleParts));
        return null;
    }

    _once(key, build) {
        if (!this.shared.has(key)) this.shared.set(key, build());
        return this.shared.get(key);
    }
}

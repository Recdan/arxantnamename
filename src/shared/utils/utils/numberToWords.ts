// Утилита для преобразования чисел в слова на русском языке

export function numberToWordsRu(number: number): string {
    const a = [
        ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
        ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
    ];
    const b = ['', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
    const c = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
    const d = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
    const e = [
        ['рубль', 'рубля', 'рублей', 1],
        ['тысяча', 'тысячи', 'тысяч', 0],
        ['миллион', 'миллиона', 'миллионов', 1],
    ];

    const [rubles, kopeks] = number.toFixed(2).split('.').map(Number);
    
    if (rubles === 0) {
        return `Ноль рублей ${kopeks.toString().padStart(2, '0')} копеек`;
    }

    let str = [];
    let num = rubles;
    let level = 0;

    while (num > 0) {
        let n = num % 1000;
        num = Math.floor(num / 1000);
        if (n === 0 && level > 0) {
            level++;
            continue;
        }
        let r = [];
        let t = n;
        r.push(d[Math.floor(t / 100)]);
        t %= 100;
        if (t > 9 && t < 20) {
            r.push(b[t - 9]);
        } else {
            r.push(c[Math.floor(t / 10)]);
            r.push(a[e[level][3]][t % 10]);
        }

        let i = n % 10;
        if (n > 4 && n < 21) r.push(e[level][2]);
        else if (i === 1) r.push(e[level][0]);
        else if (i > 1 && i < 5) r.push(e[level][1]);
        else r.push(e[level][2]);

        str.unshift(r.join(' '));
        level++;
    }

    let result = str.join(' ').replace(/\s+/g, ' ').trim();
    result = result.charAt(0).toUpperCase() + result.slice(1);
    
    return `${result} ${kopeks.toString().padStart(2, '0')} копеек`;
}


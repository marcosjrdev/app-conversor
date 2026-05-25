import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Currency = 'BRL' | 'USD' | 'EUR' | 'GBP' | 'ARS';

type ExchangeResponse = {
  result: 'success' | 'error';
  base_code: Currency;
  rates: Partial<Record<Currency, number>>;
};

const currencies: Currency[] = ['BRL', 'USD', 'EUR', 'GBP', 'ARS'];

const currencyNames: Record<Currency, string> = {
  BRL: 'Real',
  USD: 'Dolar',
  EUR: 'Euro',
  GBP: 'Libra',
  ARS: 'Peso',
};

const currencyFormatter = (currency: Currency) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  });

export default function App() {
  const [amount, setAmount] = useState('100');
  const [fromCurrency, setFromCurrency] = useState<Currency>('USD');
  const [toCurrency, setToCurrency] = useState<Currency>('BRL');
  const [convertedValue, setConvertedValue] = useState<number | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const numericAmount = useMemo(() => {
    const normalizedAmount = amount.replace(',', '.');
    return Number(normalizedAmount);
  }, [amount]);

  async function handleConvert() {
    Keyboard.dismiss();
    setError('');
    setConvertedValue(null);
    setRate(null);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Digite um valor maior que zero.');
      return;
    }

    if (fromCurrency === toCurrency) {
      setConvertedValue(numericAmount);
      setRate(1);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(
        `https://open.er-api.com/v6/latest/${fromCurrency}`,
      );

      if (!response.ok) {
        throw new Error('Nao foi possivel consultar a API.');
      }

      const data = (await response.json()) as ExchangeResponse;
      const nextRate = data.rates[toCurrency];

      if (data.result !== 'success' || typeof nextRate !== 'number') {
        throw new Error('A API nao retornou essa cotacao.');
      }

      setRate(nextRate);
      setConvertedValue(numericAmount * nextRate);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Algo deu errado ao converter.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.container}>
        <Text style={styles.title}>Conversor de moedas</Text>
        <Text style={styles.subtitle}>Teste simples usando cotacao em tempo real.</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Valor</Text>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={setAmount}
            placeholder="Ex: 100"
            placeholderTextColor="#8d9aab"
            style={styles.input}
            value={amount}
          />

          <CurrencySelector
            label="De"
            selectedCurrency={fromCurrency}
            onSelect={setFromCurrency}
          />

          <CurrencySelector
            label="Para"
            selectedCurrency={toCurrency}
            onSelect={setToCurrency}
          />

          <Pressable
            disabled={loading}
            onPress={handleConvert}
            style={({ pressed }) => [
              styles.button,
              (pressed || loading) && styles.buttonPressed,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Converter</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.resultBox}>
          {convertedValue !== null ? (
            <>
              <Text style={styles.resultLabel}>Resultado</Text>
              <Text style={styles.resultValue}>
                {currencyFormatter(toCurrency).format(convertedValue)}
              </Text>
              <Text style={styles.rateText}>
                1 {fromCurrency} ={' '}
                {currencyFormatter(toCurrency).format(rate ?? 0)}
              </Text>
            </>
          ) : (
            <Text style={styles.emptyResult}>
              Informe o valor e toque em converter.
            </Text>
          )}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

type CurrencySelectorProps = {
  label: string;
  selectedCurrency: Currency;
  onSelect: (currency: Currency) => void;
};

function CurrencySelector({
  label,
  selectedCurrency,
  onSelect,
}: CurrencySelectorProps) {
  return (
    <View style={styles.selectorBlock}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.currencyGrid}>
        {currencies.map((currency) => {
          const selected = currency === selectedCurrency;

          return (
            <Pressable
              key={currency}
              onPress={() => onSelect(currency)}
              style={[styles.currencyButton, selected && styles.currencySelected]}
            >
              <Text
                style={[
                  styles.currencyCode,
                  selected && styles.currencySelectedText,
                ]}
              >
                {currency}
              </Text>
              <Text
                style={[
                  styles.currencyName,
                  selected && styles.currencySelectedText,
                ]}
              >
                {currencyNames[currency]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#14213d',
  },
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  title: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0,
  },
  subtitle: {
    color: '#cbd5e1',
    fontSize: 15,
    marginTop: 8,
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginTop: 24,
    padding: 18,
  },
  label: {
    color: '#263445',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f4f7fb',
    borderColor: '#d7dee9',
    borderRadius: 8,
    borderWidth: 1,
    color: '#121826',
    fontSize: 22,
    fontWeight: '700',
    height: 54,
    marginBottom: 16,
    paddingHorizontal: 14,
  },
  selectorBlock: {
    marginBottom: 16,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyButton: {
    alignItems: 'center',
    backgroundColor: '#f4f7fb',
    borderColor: '#d7dee9',
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 78,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  currencySelected: {
    backgroundColor: '#006d77',
    borderColor: '#006d77',
  },
  currencyCode: {
    color: '#1f2937',
    fontSize: 15,
    fontWeight: '800',
  },
  currencyName: {
    color: '#667085',
    fontSize: 11,
    marginTop: 2,
  },
  currencySelectedText: {
    color: '#ffffff',
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#e76f51',
    borderRadius: 8,
    height: 52,
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  resultBox: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginTop: 16,
    minHeight: 130,
    padding: 18,
    justifyContent: 'center',
  },
  resultLabel: {
    color: '#667085',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  resultValue: {
    color: '#121826',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0,
    marginTop: 6,
  },
  rateText: {
    color: '#465366',
    fontSize: 14,
    marginTop: 8,
  },
  emptyResult: {
    color: '#667085',
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    color: '#ffd4c8',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
});

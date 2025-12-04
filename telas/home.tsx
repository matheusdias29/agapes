import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { NavigationProp } from '@react-navigation/native';
import { FontAwesome as Icon } from '@expo/vector-icons';


type RootStackParamList = {
  Home: undefined;
  Novasvendas: undefined;
  Vendas: undefined;
  Clientes: undefined;
  FinancasScreen: undefined;
  DIA: undefined;
  Despesas: undefined;
  VENDA: undefined
  // Add Score route
  Score: undefined;
  Estoque: undefined;
};

type HomeScreenProps = {
  navigation: NavigationProp<RootStackParamList, 'Home'>;
};

const HomeScreen = ({ navigation }: HomeScreenProps) => {
 const { width } = useWindowDimensions();
 const numColumns = 3;
 const isWeb = Platform.OS === 'web';
 const spacing = isWeb ? 6 : 8;
 const horizontalPadding = 0;
 const calculatedTile = Math.floor(
   (width - horizontalPadding * 2 - spacing * (numColumns - 1)) / numColumns
 );
 const tileSize = isWeb ? Math.min(calculatedTile, 120) : calculatedTile;
 const iconSize = isWeb ? 24 : 36;
 const labelFontSize = isWeb ? 12 : 14;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator
    >
      <Text style={styles.title}>Bem vindo de volta!</Text>

      <View style={styles.buttonGrid}>
        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('Novasvendas')}
        >
          <Icon name="shopping-cart" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>NOVA VENDA</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('Vendas')}
        >
          <Icon name="list-alt" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>CONTABILIDADE</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('Clientes')}
        >
          <Icon name="users" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>CLIENTES</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('FinancasScreen')}
        >
          <Icon name="line-chart" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>FINANÇAS</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('DIA')}
        >
          <Icon name="file-text-o" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>LANÇAMENTOS</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('VENDA')}
        >
          <Icon name="dollar" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>VENDAS</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('Despesas')}
        >
          <Icon name="dollar" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>DESPESAS</Text>
        </TouchableOpacity>

        {/* New Score button */}
        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('Score')}
        >
          <Icon name="bar-chart" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>SCORE</Text>
        </TouchableOpacity>

        {/* New Estoque button */}
        <TouchableOpacity
          style={[styles.squareButton, { width: tileSize, height: tileSize, margin: spacing }]}
         onPress={() => navigation.navigate('Estoque')}
        >
          <Icon name="archive" size={iconSize} color="#000" />
          <Text style={[styles.buttonLabel, { fontSize: labelFontSize }]}>ESTOQUE</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#FEF6E9',
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 32, // garante rolagem até o último item
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  buttonGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  squareButton: {
    backgroundColor: '#fdd4e6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  buttonLabel: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default HomeScreen;

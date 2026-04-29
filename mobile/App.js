import React, { useState, createContext, useContext, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet,
  Alert, ScrollView, SafeAreaView, ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// API configuration
const API_URL = 'http://localhost:5000/api'; // Use your IP for physical devices

const AuthContext = createContext();

// Colors - Warm Palette
const COLORS = {
  primary: '#E67E22', // Orange
  secondary: '#D35400', // Darker Orange
  background: '#FFF5EE', // Seashell
  text: '#2C3E50',
  white: '#FFFFFF',
  gray: '#95A5A6',
  error: '#E74C3C'
};

// --- AUTH SCREENS ---

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);

  const handleLogin = async () => {
    try {
      const res = await axios.post(`${API_URL}/login`, { email, password });
      login(res.data.token, res.data.user);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.error || 'Error al iniciar sesión');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>LA PLAZUELA</Text>
      <TextInput
        style={styles.input} placeholder="Correo electrónico"
        value={email} onChangeText={setEmail} keyboardType="email-address"
      />
      <TextInput
        style={styles.input} placeholder="Contraseña"
        value={password} onChangeText={setPassword} secureTextEntry
      />
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Iniciar Sesión</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.linkText}>¿No tienes cuenta? Regístrate</Text>
      </TouchableOpacity>
    </View>
  );
};

const RegisterScreen = ({ navigation }) => {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ci, setCi] = useState('');

  const handleRegister = async () => {
    if (!/^[a-zA-Z\s]+$/.test(nombre)) {
        return Alert.alert('Error', 'El nombre solo debe contener letras');
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return Alert.alert('Error', 'Correo electrónico no válido');
    }

    try {
      await axios.post(`${API_URL}/register`, { nombre, email, password, ci });
      Alert.alert('Éxito', 'Usuario registrado correctamente');
      navigation.navigate('Login');
    } catch (e) {
      Alert.alert('Error', 'Error al registrar usuario');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Registro</Text>
      <TextInput style={styles.input} placeholder="Nombre completo" value={nombre} onChangeText={setNombre} />
      <TextInput style={styles.input} placeholder="Correo electrónico" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <TextInput style={styles.input} placeholder="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />
      <TextInput style={styles.input} placeholder="Cédula" value={ci} onChangeText={setCi} keyboardType="numeric" />
      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Registrarse</Text>
      </TouchableOpacity>
    </View>
  );
};

// --- CUSTOMER SCREENS ---

const HomeScreen = ({ navigation }) => {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState(null);

  useEffect(() => {
    fetchData();
  }, [search, selectedCat]);

  const fetchData = async () => {
    try {
      const prodRes = await axios.get(`${API_URL}/products`, { params: { search, category: selectedCat } });
      setProducts(prodRes.data);
      const catRes = await axios.get(`${API_URL}/categories`);
      setCategories(catRes.data);
    } catch (e) { console.log(e); }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <TextInput
        style={styles.searchInput} placeholder="Buscar productos..."
        value={search} onChangeText={setSearch}
      />
      <View style={{ height: 50 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity onPress={() => setSelectedCat(null)} style={[styles.catItem, !selectedCat && styles.activeCat]}>
                  <Text>Todos</Text>
              </TouchableOpacity>
              {categories.map(cat => (
                  <TouchableOpacity
                    key={cat.id_cat}
                    onPress={() => setSelectedCat(cat.nombre_cat)}
                    style={[styles.catItem, selectedCat === cat.nombre_cat && styles.activeCat]}
                  >
                      <Text>{cat.nombre_cat}</Text>
                  </TouchableOpacity>
              ))}
          </ScrollView>
      </View>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id_prod.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.productCard} onPress={() => navigation.navigate('Details', { product: item })}>
            <Text style={styles.productName}>{item.nombre_prod}</Text>
            <Text style={styles.productPrice}>${item.precio_prod}</Text>
            <Text style={styles.productCat}>{item.nombre_cat}</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
};

const DetailsScreen = ({ route, navigation }) => {
  const { product } = route.params;
  const [qty, setQty] = useState(1);
  const { token } = useContext(AuthContext);

  const addToCart = async () => {
    try {
      await axios.post(`${API_URL}/cart`, { producto_id: product.id_prod, cantidad: qty }, {
          headers: { Authorization: `Bearer ${token}` }
      });
      Alert.alert('Éxito', 'Añadido al carrito');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'No se pudo añadir al carrito');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{product.nombre_prod}</Text>
      <Text>{product.descripcion_prod}</Text>
      <Text style={styles.priceLarge}>Precio: ${product.precio_prod}</Text>
      <View style={styles.qtyContainer}>
          <TouchableOpacity onPress={() => setQty(Math.max(1, qty - 1))} style={styles.qtyBtn}><Text>-</Text></TouchableOpacity>
          <Text style={styles.qtyText}>{qty}</Text>
          <TouchableOpacity onPress={() => setQty(qty + 1)} style={styles.qtyBtn}><Text>+</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.button} onPress={addToCart}>
        <Text style={styles.buttonText}>Añadir al Carrito</Text>
      </TouchableOpacity>
    </View>
  );
};

const CartScreen = () => {
  const [cart, setCart] = useState([]);
  const { token } = useContext(AuthContext);

  const fetchCart = async () => {
    try {
      const res = await axios.get(`${API_URL}/cart`, { headers: { Authorization: `Bearer ${token}` } });
      setCart(res.data);
    } catch (e) { console.log(e); }
  };

  useEffect(() => { fetchCart(); }, []);

  const total = cart.reduce((sum, item) => sum + (item.precio_prod * item.cantidad_car), 0);

  const emptyCart = async () => {
      try {
          await axios.delete(`${API_URL}/cart`, { headers: { Authorization: `Bearer ${token}` } });
          setCart([]);
      } catch (e) { Alert.alert('Error', 'No se pudo vaciar el carrito'); }
  };

  const confirmOrder = async () => {
      try {
          await axios.post(`${API_URL}/orders`, { direccion_envio: 'Dirección guardada' }, {
              headers: { Authorization: `Bearer ${token}` }
          });
          Alert.alert('Éxito', 'Pedido realizado');
          setCart([]);
      } catch (e) { Alert.alert('Error', 'No se pudo confirmar el pedido'); }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={cart}
        keyExtractor={(item) => item.id_car.toString()}
        renderItem={({ item }) => (
          <View style={styles.cartItem}>
            <Text>{item.nombre_prod} (x{item.cantidad_car})</Text>
            <Text>${(item.precio_prod * item.cantidad_car).toFixed(2)}</Text>
          </View>
        )}
      />
      <Text style={styles.totalText}>Total: ${total.toFixed(2)}</Text>
      <View style={styles.row}>
          <TouchableOpacity style={[styles.button, { backgroundColor: COLORS.error, flex: 1, marginRight: 5 }]} onPress={emptyCart}>
            <Text style={styles.buttonText}>Vaciar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, { flex: 1, marginLeft: 5 }]} onPress={confirmOrder}>
            <Text style={styles.buttonText}>Confirmar</Text>
          </TouchableOpacity>
      </View>
    </View>
  );
};

const ProfileScreen = () => {
    const { token, user, logout } = useContext(AuthContext);
    const [nombre, setNombre] = useState(user.nombre);
    const [email, setEmail] = useState(user.email);
    const [telefono, setTelefono] = useState('');
    const [direccion, setDireccion] = useState('');

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await axios.get(`${API_URL}/profile`, { headers: { Authorization: `Bearer ${token}` } });
            setNombre(res.data.nombre_usu);
            setEmail(res.data.email_usu);
            setTelefono(res.data.telefono_usu || '');
            setDireccion(res.data.direccion_usu || '');
        } catch (e) { console.log(e); }
    };

    const handleUpdate = async () => {
        try {
            await axios.put(`${API_URL}/profile`, { nombre, email, telefono, direccion }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            Alert.alert('Éxito', 'Perfil actualizado');
        } catch (e) { Alert.alert('Error', 'No se pudo actualizar'); }
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.label}>ID Única: {user.id}</Text>
            <TextInput style={styles.input} value={nombre} onChangeText={setNombre} placeholder="Nombre" />
            <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" />
            <TextInput style={styles.input} value={telefono} onChangeText={setTelefono} placeholder="Teléfono" />
            <TextInput style={styles.input} value={direccion} onChangeText={setDireccion} placeholder="Dirección" />
            <TouchableOpacity style={styles.button} onPress={handleUpdate}>
                <Text style={styles.buttonText}>Actualizar Datos</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, { backgroundColor: COLORS.gray }]} onPress={logout}>
                <Text style={styles.buttonText}>Cerrar Sesión</Text>
            </TouchableOpacity>
        </ScrollView>
    );
};

// --- REPARTIDOR SCREEN ---

const DeliveryScreen = () => {
    const [orders, setOrders] = useState([]);
    const { token, user } = useContext(AuthContext);
    const [ciInput, setCiInput] = useState('');

    useEffect(() => { fetchOrders(); }, []);

    const fetchOrders = async () => {
        try {
            const res = await axios.get(`${API_URL}/delivery/pending`, { headers: { Authorization: `Bearer ${token}` } });
            setOrders(res.data);
        } catch (e) { console.log(e); }
    };

    const updateStatus = async (orderId, newStatus) => {
        if (!ciInput) return Alert.alert('Error', 'Ingrese su cédula para continuar');
        try {
            await axios.put(`${API_URL}/delivery/status`, { orderId, status: newStatus, ci: ciInput }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchOrders();
        } catch (e) { Alert.alert('Error', e.response?.data?.error || 'Error al actualizar'); }
    };

    return (
        <View style={styles.container}>
            <TextInput style={styles.input} placeholder="Confirme su Cédula" value={ciInput} onChangeText={setCiInput} keyboardType="numeric" />
            <FlatList
                data={orders}
                keyExtractor={(item) => item.id_ped.toString()}
                renderItem={({ item }) => (
                    <View style={styles.orderCard}>
                        <Text>Pedido #{item.id_ped} - {item.estado_ped}</Text>
                        <Text>Total: ${item.total_ped}</Text>
                        <View style={styles.row}>
                            {item.estado_ped === 'pendiente' && (
                                <TouchableOpacity style={styles.smallBtn} onPress={() => updateStatus(item.id_ped, 'enviado')}>
                                    <Text style={styles.smallBtnText}>Marcar Enviado</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'green' }]} onPress={() => updateStatus(item.id_ped, 'entregado')}>
                                <Text style={styles.smallBtnText}>Marcar Entregado</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            />
        </View>
    );
};

// --- ADMIN SCREEN ---

const AdminScreen = () => {
    const { token, user } = useContext(AuthContext);
    const [ciInput, setCiInput] = useState('');
    const [access, setAccess] = useState(false);
    const [view, setView] = useState('menu'); // menu, products, users
    const [products, setProducts] = useState([]);
    const [users, setUsers] = useState([]);

    const fetchProducts = async () => {
        const res = await axios.get(`${API_URL}/products`);
        setProducts(res.data);
    };

    const fetchUsers = async () => {
        const res = await axios.get(`${API_URL}/admin/users`, { headers: { Authorization: `Bearer ${token}` } });
        setUsers(res.data);
    };

    const deleteProduct = async (id) => {
        try {
            await axios.delete(`${API_URL}/admin/products/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            fetchProducts();
        } catch (e) { Alert.alert('Error', 'No se pudo eliminar'); }
    };

    if (!access) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Panel Admin</Text>
                <TextInput style={styles.input} placeholder="Ingrese Cédula para Acceder" value={ciInput} onChangeText={setCiInput} keyboardType="numeric" />
                <TouchableOpacity style={styles.button} onPress={() => ciInput === user.ci ? setAccess(true) : Alert.alert('Error', 'Cédula incorrecta')}>
                    <Text style={styles.buttonText}>Entrar</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (view === 'products') {
        return (
            <View style={styles.container}>
                <TouchableOpacity onPress={() => setView('menu')}><Text style={styles.linkText}>← Volver</Text></TouchableOpacity>
                <Text style={styles.title}>Productos</Text>
                <FlatList
                    data={products}
                    keyExtractor={item => item.id_prod.toString()}
                    renderItem={({ item }) => (
                        <View style={styles.orderCard}>
                            <Text>{item.nombre_prod} - ${item.precio_prod}</Text>
                            <TouchableOpacity onPress={() => deleteProduct(item.id_prod)}><Text style={{ color: 'red' }}>Eliminar</Text></TouchableOpacity>
                        </View>
                    )}
                />
            </View>
        );
    }

    if (view === 'users') {
        return (
            <View style={styles.container}>
                <TouchableOpacity onPress={() => setView('menu')}><Text style={styles.linkText}>← Volver</Text></TouchableOpacity>
                <Text style={styles.title}>Usuarios</Text>
                <FlatList
                    data={users}
                    keyExtractor={item => item.id_usu.toString()}
                    renderItem={({ item }) => (
                        <View style={styles.orderCard}>
                            <Text>{item.nombre_usu} ({item.nombre_rol})</Text>
                            <Text>{item.email_usu}</Text>
                        </View>
                    )}
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Administración</Text>
            <TouchableOpacity style={styles.button} onPress={() => { fetchProducts(); setView('products'); }}>
                <Text style={styles.buttonText}>Gestionar Productos</Text>
            </TouchableOpacity>
            <View style={{ height: 10 }} />
            <TouchableOpacity style={styles.button} onPress={() => { fetchUsers(); setView('users'); }}>
                <Text style={styles.buttonText}>Ver Usuarios</Text>
            </TouchableOpacity>
        </View>
    );
};

// --- NAVIGATION ---

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const CustomerTabs = () => (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: COLORS.primary }}>
        <Tab.Screen name="Tienda" component={HomeScreen} />
        <Tab.Screen name="Carrito" component={CartScreen} />
        <Tab.Screen name="Perfil" component={ProfileScreen} />
    </Tab.Navigator>
);

export default function App() {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStorage();
  }, []);

  const loadStorage = async () => {
    const savedToken = await AsyncStorage.getItem('token');
    const savedUser = await AsyncStorage.getItem('user');
    if (savedToken) {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  };

  const login = async (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    await AsyncStorage.setItem('token', newToken);
    await AsyncStorage.setItem('user', JSON.stringify(newUser));
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    await AsyncStorage.clear();
  };

  if (loading) return <ActivityIndicator size="large" color={COLORS.primary} />;

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      <NavigationContainer>
        <Stack.Navigator>
          {!token ? (
            <>
              <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Register" component={RegisterScreen} />
            </>
          ) : user.role === 'repartidor' ? (
            <Stack.Screen name="Delivery" component={DeliveryScreen} options={{
                headerRight: () => <TouchableOpacity onPress={logout} style={{ marginRight: 10 }}><Text>Salir</Text></TouchableOpacity>
            }} />
          ) : user.role === 'administrador' ? (
            <Stack.Screen name="Admin" component={AdminScreen} options={{
                headerRight: () => <TouchableOpacity onPress={logout} style={{ marginRight: 10 }}><Text>Salir</Text></TouchableOpacity>
            }} />
          ) : (
            <Stack.Screen name="Main" component={CustomerTabs} options={{ headerShown: false }} />
          )}
          <Stack.Screen name="Details" component={DetailsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: COLORS.background, justifyContent: 'center' },
  safeContainer: { flex: 1, backgroundColor: COLORS.background },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.primary, marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: COLORS.white, padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#ddd' },
  button: { backgroundColor: COLORS.primary, padding: 15, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  linkText: { color: COLORS.secondary, marginTop: 15, textAlign: 'center' },
  searchInput: { backgroundColor: COLORS.white, margin: 10, padding: 10, borderRadius: 20, borderWidth: 1, borderColor: '#ddd' },
  catItem: { padding: 10, marginHorizontal: 5, backgroundColor: '#eee', borderRadius: 15, height: 40 },
  activeCat: { backgroundColor: COLORS.primary },
  productCard: { backgroundColor: COLORS.white, margin: 10, padding: 15, borderRadius: 10, elevation: 3 },
  productName: { fontSize: 18, fontWeight: 'bold' },
  productPrice: { color: COLORS.primary, fontSize: 16 },
  productCat: { color: COLORS.gray, fontSize: 12 },
  priceLarge: { fontSize: 20, fontWeight: 'bold', marginVertical: 10 },
  qtyContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  qtyBtn: { width: 40, height: 40, backgroundColor: '#ddd', justifyContent: 'center', alignItems: 'center', borderRadius: 20 },
  qtyText: { marginHorizontal: 20, fontSize: 18 },
  cartItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1, borderColor: '#eee' },
  totalText: { fontSize: 22, fontWeight: 'bold', textAlign: 'right', marginVertical: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 14, color: COLORS.gray, marginBottom: 5 },
  orderCard: { backgroundColor: COLORS.white, padding: 15, margin: 10, borderRadius: 10, elevation: 2 },
  smallBtn: { backgroundColor: COLORS.primary, padding: 8, borderRadius: 5, marginTop: 5 },
  smallBtnText: { color: COLORS.white, fontSize: 12 }
});

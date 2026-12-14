import {useState} from 'react';
import {type RegisterOptions, useForm} from 'react-hook-form';
import {Alert, Box, Button, Card, CardContent, Container, Grid, Tab, Tabs, TextField, Typography} from '@mui/material';
import {useAuth} from "../auth/AuthContext.tsx";
import {useLocation, useNavigate} from "react-router";
import {isAxiosError} from "axios";

type AuthMode = 'login' | 'register';

interface AuthFormValues {
    login: string;
    password: string;
    lastName: string;
    firstName: string;
    patronymic: string;
}

export const AuthPage = () => {
    const { login, register } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const from = location.state?.from?.pathname || '/';

    const [mode, setMode] = useState<AuthMode>('login');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const { register: formRegister, handleSubmit, clearErrors, formState: { errors } } = useForm<AuthFormValues>({
        defaultValues: { login: '', password: '', lastName: '', firstName: '', patronymic: '' }
    });

    const isRegisterMode = mode === 'register';

    const loginRules: RegisterOptions<AuthFormValues, 'login'> = isRegisterMode
        ? {
            required: 'Придумайте логин',
            pattern: {
                value: /^[a-zA-Z0-9._-]{5,30}$/,
                message: 'Логин должен содержать от 5 до 30 символов: латиница, цифры, . _ -'
            }
        }
        : {
            required: 'Введите логин'
        };

    const passwordRules: RegisterOptions<AuthFormValues, 'password'> = isRegisterMode
        ? {
            required: 'Придумайте пароль',
            minLength: {value: 6, message: 'Пароль должен содержать не менее 6 символов'}
        }
        : {
            required: 'Введите пароль'
        };

    const lastNameRules: RegisterOptions<AuthFormValues, 'lastName'> = {
        required: 'Укажите фамилию'
    };

    const firstNameRules: RegisterOptions<AuthFormValues, 'firstName'> = {
        required: 'Укажите имя'
    };

    const onSubmit = async (data: AuthFormValues) => {
        setError(null);
        setIsLoading(true);
        try {
            if (mode === 'register') {
                await register(data.login, data.password, {
                    lastName: data.lastName.trim(),
                    firstName: data.firstName.trim(),
                    patronymic: data.patronymic.trim() || null
                });
            } else {
                await login(data.login, data.password);
            }
            navigate(from, { replace: true });
        } catch (error) {
            if (isAxiosError(error)) {
                if (error.response?.status === 401 || error.response?.status === 404) {
                    setError('Неверный логин или пароль');
                } else if (error.response?.status === 409) {
                    setError('Логин уже занят другим пользователем');
                } else {
                    setError('Ошибка сервера, пожалуйста, попробуйте позже');
                }
            } else {
                setError('Неизвестная ошибка');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Container maxWidth="xs" sx={{ mt: 8 }}>
            <Card>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs
                        value={mode}
                        onChange={(_, newVal) => { setMode(newVal); setError(null); clearErrors(); }}
                        variant="fullWidth"
                    >
                        <Tab label="Войти" value="login" />
                        <Tab label="Зарегистрироваться" value="register" />
                    </Tabs>
                </Box>

                <CardContent sx={{ pt: 3 }}>
                    <Typography variant="h5" align="center" gutterBottom>
                        {mode === 'login' ? 'С возвращением!' : 'Создать новый аккаунт'}
                    </Typography>

                    {mode === 'register' && (
                        <Typography variant="body2" color="text.secondary" align="center">
                            Зарегистрируйтесь, чтобы сохранить доступ к вашим тестам с любых устройств
                        </Typography>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)}>
                        <TextField
                            label="Логин"
                            fullWidth
                            margin="normal"
                            {...formRegister('login', loginRules)}
                            error={!!errors.login}
                            helperText={errors.login?.message as string}
                        />

                        <TextField
                            label="Пароль"
                            type="password"
                            fullWidth
                            margin="normal"
                            {...formRegister('password', passwordRules)}
                            error={!!errors.password}
                            helperText={errors.password?.message as string}
                        />

                        {isRegisterMode && (
                            <Grid container spacing={2}>
                                <Grid size={{xs: 12, sm: 6}}>
                                    <TextField
                                        label="Фамилия"
                                        fullWidth
                                        margin="normal"
                                        {...formRegister('lastName', lastNameRules)}
                                        error={!!errors.lastName}
                                        helperText={errors.lastName?.message as string}
                                    />
                                </Grid>
                                <Grid size={{xs: 12, sm: 6}}>
                                    <TextField
                                        label="Имя"
                                        fullWidth
                                        margin="normal"
                                        {...formRegister('firstName', firstNameRules)}
                                        error={!!errors.firstName}
                                        helperText={errors.firstName?.message as string}
                                    />
                                </Grid>
                                <Grid size={{xs: 12}}>
                                    <TextField
                                        label="Отчество"
                                        fullWidth
                                        margin="normal"
                                        {...formRegister('patronymic')}
                                        helperText="Необязательно"
                                    />
                                </Grid>
                            </Grid>
                        )}

                        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            size="large"
                            sx={{ mt: 3 }}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Загрузка...' : (mode === 'login' ? 'Войти' : 'Зарегистрироваться')}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </Container>
    );
};

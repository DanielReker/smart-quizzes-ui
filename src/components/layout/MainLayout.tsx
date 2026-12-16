import {AppBar, Box, Button, Container, Stack, Toolbar, Typography} from '@mui/material';
import {useAuth} from "../../auth/AuthContext.tsx";
import {Link, Outlet, useLocation, useNavigate} from "react-router";

export const MainLayout = () => {
    const { isRegistered, userLogin, userFullName, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const handleLoginClick = () => {
        navigate('/login', { state: { from: location } });
    };

    return (
        <>
            <AppBar position="static">
                <Toolbar>
                    <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                        <Link to="/" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>
                            Smart Quizzes
                        </Link>
                    </Typography>

                    <Box display="flex" gap={2} alignItems="center">
                        {isRegistered ? (
                            <>
                                <Stack alignItems="flex-end" sx={{ lineHeight: 1.2 }}>
                                    <Typography
                                        variant="body2"
                                        fontWeight={600}
                                        sx={{ display: { xs: 'none', sm: 'block' } }}
                                    >
                                        {userFullName}
                                    </Typography>
                                    <Typography variant="caption" sx={{ opacity: 0.75 }}>
                                        {userLogin}
                                    </Typography>
                                </Stack>
                                <Button color="inherit" onClick={logout}>Выйти</Button>
                            </>
                        ) : (
                            <>
                                <Typography variant="caption" sx={{ display: { xs: 'none', sm: 'block' } }}>
                                    Вы гость
                                </Typography>
                                <Button color="inherit" variant="outlined" onClick={handleLoginClick}>
                                    Войти / Зарегистрироваться
                                </Button>
                            </>
                        )}
                    </Box>
                </Toolbar>
            </AppBar>
            <Container sx={{ mt: 4 }}>
                <Outlet />
            </Container>
        </>
    );
};

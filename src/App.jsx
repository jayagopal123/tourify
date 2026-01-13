import React, { useState, useEffect } from 'react';
// We will load the Supabase script dynamically.
import { LogOut, User, DollarSign, Clock, Calendar, CheckCircle, XCircle, Package, Users, Plus, Trash2 } from 'lucide-react'; // Importing icons

// --- Paste your Supabase credentials here ---
// I have used the keys you provided.
const SUPABASE_URL = 'https://dpfwpvwpfpnjthzgyfyl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwZndwdndwZnBuanRoemd5ZnlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE0Njk3MjIsImV4cCI6MjA3NzA0NTcyMn0.sJkrg9GP6En6oXKwiCoOHRJ059evONzcY0pWcIu9sr8';
// ------------------------------------------

/**
 * Main App Component
 * Handles script loading, authentication, and routing
 */
export default function App() {
	const [supabaseClient, setSupabaseClient] = useState(null);
	const [session, setSession] = useState(null);
	const [userRole, setUserRole] = useState(null);
	const [loading, setLoading] = useState(true);
	const [initError, setInitError] = useState(null);

	// Helper function to get today's date in YYYY-MM-DD format for the input
	const getTodayDate = () => {
		const today = new Date();
		const yyyy = today.getFullYear();
		const mm = String(today.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
		const dd = String(today.getDate()).padStart(2, '0');
		return `${yyyy}-${mm}-${dd}`;
	};

	useEffect(() => {
		// Set the entire page background to a high-contrast dark theme
		document.body.className = 'bg-gray-900 text-gray-100 font-sans';

		// Dynamically load Tailwind CSS and Supabase-JS
		// This bypasses all React build/import errors.

		// 1. Load Tailwind CSS
		const tailwindScript = document.createElement('script');
		tailwindScript.src = 'https://cdn.tailwindcss.com';
		tailwindScript.onload = () => {
			// 2. After Tailwind loads, load Supabase
			const supabaseScript = document.createElement('script');
			supabaseScript.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';

			supabaseScript.onload = () => {
				// 3. Both scripts are loaded. Initialize Supabase client.
				try {
					const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
					setSupabaseClient(client);
				} catch (error) {
					setInitError(`Failed to initialize Supabase: ${error.message}. Check your URL and Key.`);
					setLoading(false);
				}
			};

			supabaseScript.onerror = () => {
				setInitError('Failed to load the Supabase-JS script. Check network connection.');
				setLoading(false);
			};

			document.head.appendChild(supabaseScript);
		};

		tailwindScript.onerror = () => {
			setInitError('Failed to load the Tailwind CSS script. Check network connection.');
			setLoading(false);
		};

		document.head.appendChild(tailwindScript);
	}, []);

	useEffect(() => {
		if (!supabaseClient) {
			return;
		}

		setLoading(true);

		// Check for an active session
		supabaseClient.auth.getSession().then(({ data: { session } }) => {
			setSession(session);
			if (session) {
				fetchUserRole(session.user.id);
			} else {
				setLoading(false);
			}
		});

		// Listen for auth changes (login/logout)
		const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(
			(_event, session) => {
				setSession(session);
				if (session) {
					fetchUserRole(session.user.id);
				} else {
					setUserRole(null);
					setLoading(false);
				}
			}
		);

		return () => subscription.unsubscribe();
	}, [supabaseClient]);

	// Helper function to get the user's role
	const fetchUserRole = async (userId) => {
		setLoading(true);
		try {
			const { data, error } = await supabaseClient
				.from('profiles')
				.select('role')
				.eq('id', userId)
				.single();

			if (error) throw error;
			if (data) {
				setUserRole(data.role);
			}
		} catch (error) {
			console.error('Error fetching user role:', error.message);
			// Don't set error message on UI, just default to 'user'
			setUserRole('user');
		} finally {
			setLoading(false);
		}
	};

	const handleLogout = async () => {
		if (supabaseClient) {
			await supabaseClient.auth.signOut();
		}
	};

	if (initError) {
		return (
			<div className="flex items-center justify-center min-h-screen bg-gray-900 text-gray-100">
				<div className="max-w-md bg-gray-800 p-8 rounded-xl shadow-2xl border border-red-700">
					<h2 className="text-3xl font-bold text-center text-red-500 mb-6">Initialization Error</h2>
					<p className="text-gray-300 text-center">{initError}</p>
				</div>
			</div>
		);
	}

	if (loading || !supabaseClient) {
		return <FullScreenLoader />;
	}

	return (
		<div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
			<Navbar session={session} onLogout={handleLogout} userRole={userRole} />
			<div className="container mx-auto p-4 md:p-8 max-w-7xl flex-grow">
				{!session ? (
					<AuthPage supabaseClient={supabaseClient} />
				) : userRole === 'admin' ? (
					<AdminDashboard user={session.user} supabaseClient={supabaseClient} getTodayDate={getTodayDate} />
				) : (
					<UserDashboard user={session.user} supabaseClient={supabaseClient} />
				)}
			</div>
		</div>
	);
}

/**
 * Navigation Bar
 */
const Navbar = ({ session, onLogout, userRole }) => (
	<nav className="bg-gray-800 border-b border-gray-700 shadow-xl sticky top-0 z-10">
		<div className="container mx-auto px-4 md:px-8 py-4 flex justify-between items-center max-w-7xl">
			<div className="flex items-center space-x-2">
				<Package className="w-6 h-6 text-teal-400" />
				<h1 className="text-2xl font-extrabold text-teal-400 tracking-wider">
					TourVista
				</h1>
			</div>
			{session && (
				<div className="flex items-center space-x-4">
					<span className="text-sm font-medium text-gray-400 hidden sm:inline">
						{userRole === 'admin' ? 'ADMIN' : 'USER'} | {session.user.email}
					</span>
					<button
						onClick={onLogout}
						title="Logout"
						className="flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-xl shadow-lg transition duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
					>
						<LogOut className="w-5 h-5" />
						<span className="hidden sm:inline">Logout</span>
					</button>
				</div>
			)}
		</div>
	</nav>
);

/**
 * Authentication Page (Login / Sign Up)
 */
const AuthPage = ({ supabaseClient }) => {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState('');

	const handleLogin = async (e) => {
		e.preventDefault();
		setLoading(true);
		setMessage('');
		const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
		if (error) setMessage(error.message);
		setLoading(false);
	};

	const handleSignUp = async (e) => {
		e.preventDefault();
		setLoading(true);
		setMessage('');
		const { error } = await supabaseClient.auth.signUp({ email, password });
		if (error) {
			setMessage(error.message);
		} else {
			setMessage('Signup successful! Please check your email to verify (if enabled).');
		}
		setLoading(false);
	};

	return (
		<div className="max-w-lg mx-auto mt-10 p-4 md:p-8">
			<div className="bg-gray-800 p-8 rounded-3xl shadow-2xl border border-gray-700/50 hover:border-teal-500/50 transition duration-300">
				<h2 className="text-4xl font-extrabold text-center text-teal-400 mb-8 tracking-wide">
					Secure Access
				</h2>
				{message && (
					<p className={`text-center mb-6 p-4 rounded-xl shadow-inner text-sm ${
						message.includes('Error') || message.includes('Failed') || message.includes('Invalid')
							? 'bg-red-900 text-red-200 border border-red-700'
							: 'bg-green-900 text-green-200 border border-green-700'
						}`}>
						{message}
					</p>
				)}
				<form className="space-y-6">
					<FormInput
						id="email"
						type="email"
						label="Email Address"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder="enter your email"
					/>
					<FormInput
						id="password"
						type="password"
						label="Password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						placeholder="••••••••"
					/>
					<div className="flex flex-col sm:flex-row sm:justify-between gap-4 pt-4">
						<button
							onClick={handleLogin}
							disabled={loading}
							className="flex-1 flex items-center justify-center space-x-2 bg-teal-500 hover:bg-teal-600 text-gray-900 font-bold py-3 px-4 rounded-xl shadow-lg transition duration-200 disabled:opacity-50 transform hover:scale-[1.01] active:scale-[0.99]"
						>
							<User className="w-5 h-5" />
							<span>{loading ? 'Logging in...' : 'Login'}</span>
						</button>
						<button
							onClick={handleSignUp}
							disabled={loading}
							className="flex-1 flex items-center justify-center space-x-2 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition duration-200 disabled:opacity-50 transform hover:scale-[1.01] active:scale-[0.99]"
						>
							<Plus className="w-5 h-5" />
							<span>{loading ? 'Signing up...' : 'Sign Up'}</span>
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

/**
 * User Dashboard
 */
const UserDashboard = ({ user, supabaseClient }) => {
	const [packages, setPackages] = useState([]);
	const [myBookings, setMyBookings] = useState([]);
	const [loading, setLoading] = useState(true);
	const [notification, setNotification] = useState({ type: '', text: '' });

	useEffect(() => {
		fetchData();
	}, [user.id, supabaseClient]); // Added dependencies

	const showNotification = (text, type = 'success') => {
		setNotification({ text, type });
		setTimeout(() => setNotification({ text: '', type: '' }), 3000);
	};

	const fetchData = async () => {
		setLoading(true);
		try {
			// NOTE: Added 'id' to the packages selection for the join.
			const [packagesRes, bookingsRes] = await Promise.all([
  supabaseClient
    .from('packages')
    .select('*')
    .order('start_date', { ascending: true }),

  supabaseClient
    .from('bookings')
    .select('id, booking_date, packages ( id, title, price )')
    .eq('user_id', user.id)
    .order('id', { ascending: true })
]);


			if (packagesRes.error) throw packagesRes.error;
			setPackages(packagesRes.data);

			if (bookingsRes.error) throw bookingsRes.error;
			setMyBookings(bookingsRes.data);

		} catch (error) {
			showNotification(error.message, 'error');
		} finally {
			setLoading(false);
		}
	};

	const handleBookTour = async (packageId) => {
		try {
			const { error } = await supabaseClient
				.from('bookings')
				.insert({
					user_id: user.id,
					package_id: packageId,
				});

			if (error) throw error;
			showNotification('Tour booked successfully!', 'success');
			fetchData(); // Refresh the data
		} catch (error) {
			// Check for common error like duplicate booking (if RLS is set up)
			const errorMessage = error.code === '23505' ? 'You have already booked this tour.' : 'Error booking tour: ' + error.message;
			showNotification(errorMessage, 'error');
		}
	};
  async function fetchBookings() {
  const { data, error } = await supabaseClient.from("bookings").select("*");
  setBookings(data);
}

	// --- NEW: Handle Booking Deletion ---
	const handleDeleteBooking = async (bookingId) => {
		// Custom confirm dialog replacement
		const confirmDelete = await new Promise(resolve => {
			const dialog = document.getElementById('user-confirmation-modal'); // Using a unique ID
			document.getElementById('user-modal-text').textContent = 'Are you sure you want to cancel this booking? This action cannot be undone.';
			document.getElementById('user-modal-confirm-btn').onclick = () => { dialog.close(); resolve(true); };
			document.getElementById('user-modal-cancel-btn').onclick = () => { dialog.close(); resolve(false); };
			dialog.showModal();
		});

		if (!confirmDelete) return;

		setLoading(true);
		try {
			const { error } = await supabaseClient
				.from('bookings')
				.delete()
				.eq('id', bookingId);

			if (error) throw error;
			showNotification('Booking successfully cancelled!', 'success');
			fetchData(); // Refresh the data
		} catch (error) {
			showNotification('Error cancelling booking: ' + error.message, 'error');
		} finally {
			setLoading(false);
		}
	};
	// --- END NEW FUNCTION ---

	if (loading) return <FullScreenLoader />;

	return (
		<div className="space-y-10">
			<h2 className="text-4xl font-extrabold text-teal-400 mb-6 border-b border-gray-700 pb-2 tracking-wide">
				Traveler Dashboard
			</h2>

			{notification.text && (
				<Notification type={notification.type} text={notification.text} />
			)}

			{/* Section 1: My Bookings */}
			<div className="bg-gray-800 p-6 rounded-2xl shadow-2xl border border-gray-700">
				<h3 className="text-3xl font-semibold text-gray-200 mb-6 flex items-center space-x-3">
					<Calendar className="w-6 h-6 text-teal-400" />
					<span>My Upcoming Bookings</span>
				</h3>
				{myBookings.length === 0 ? (
					<p className="text-gray-400 p-4 border border-dashed border-gray-700 rounded-lg text-center">
						You haven't booked any tours yet. Explore the available packages below!
					</p>
				) : (
					<ul className="space-y-4">
						{myBookings.map((booking) => (
							<li key={booking.id} className="p-4 bg-gray-700 rounded-xl shadow-md flex justify-between items-center transition duration-200 hover:bg-gray-600/50">
								<div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4">
									<span className="text-lg font-bold text-teal-400 sm:w-1/3 break-words">
										{booking.packages?.title || 'Unknown Package'}
									</span>
									<div className="text-gray-300 text-sm flex items-center space-x-2 mt-1 sm:mt-0">
										<Clock className="w-4 h-4" />
										<span>Booked: {new Date(booking.booking_date).toLocaleDateString()}</span>
									</div>
								</div>
								
								{/* --- START NEW: Delete Button --- */}
								<div className="flex items-center space-x-4">
									<div className="text-xl font-extrabold text-white">
										${booking.packages?.price || 'N/A'}
									</div>
									<button
										onClick={() => handleDeleteBooking(booking.id)}
										title="Cancel Booking"
										className="bg-red-600 hover:bg-red-700 text-white font-semibold p-2 rounded-xl shadow transition duration-200 ml-4 flex-shrink-0 transform hover:scale-105 active:scale-95"
									>
										<Trash2 className="w-5 h-5" />
									</button>
								</div>
								{/* --- END NEW: Delete Button --- */}

							</li>
						))}
					</ul>
				)}
			</div>

			{/* Section 2: Available Tours */}
			<div className="bg-gray-800 p-6 rounded-2xl shadow-2xl border border-gray-700">
				<h3 className="text-3xl font-semibold text-gray-200 mb-6 flex items-center space-x-3">
					<Package className="w-6 h-6 text-teal-400" />
					<span>Available Tour Packages</span>
				</h3>
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
					{packages.length === 0 ? (
						<p className="text-gray-400 col-span-full p-4 border border-dashed border-gray-700 rounded-lg text-center">
							No tours are available yet. Check back later!
						</p>
					) : (
						packages.map((pkg) => {
							const isBooked = myBookings.some(b => b.packages?.id === pkg.id);
							return <PackageCard key={pkg.id} pkg={pkg} onBook={handleBookTour} isBooked={isBooked} />;
						})
					)}
				</div>
			</div>

			{/* Custom Modal for Confirmation Dialog in UserDashboard (NEW) */}
			<dialog id="user-confirmation-modal" className="bg-gray-800 p-6 rounded-xl shadow-2xl backdrop:bg-black/50 text-gray-100 border border-gray-700">
				<h4 className="text-xl font-bold text-red-400 mb-4">Confirm Cancellation</h4>
				<p id="user-modal-text" className="text-gray-300 mb-6"></p>
				<div className="flex justify-end space-x-3">
					<button id="user-modal-cancel-btn" className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200">
						Cancel
					</button>
					<button id="user-modal-confirm-btn" className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200">
						Confirm
					</button>
				</div>
			</dialog>
		</div>
	);
};

/**
 * Admin Dashboard
 */
const AdminDashboard = ({ user, supabaseClient, getTodayDate }) => {
	const [allBookings, setAllBookings] = useState([]);
	const [packages, setPackages] = useState([]);
	const [loading, setLoading] = useState(true);
	const [notification, setNotification] = useState({ type: '', text: '' });

	const [newPkg, setNewPkg] = useState({
		title: '',
		description: '',
		price: 500,
		duration_days: 7,
		image_url: 'https://placehold.co/600x400/111827/FFFFFF?text=Tour+Placeholder',
		start_date: getTodayDate()
	});

	useEffect(() => {
		fetchAdminData();
	}, [supabaseClient]);

	const showNotification = (text, type = 'success') => {
		setNotification({ text, type });
		setTimeout(() => setNotification({ text: '', type: '' }), 3000);
	};

	const fetchAdminData = async () => {
		setLoading(true);
		try {
			const [bookingsRes, packagesRes] = await Promise.all([
				supabaseClient.from('bookings').select('id, booking_date, profiles ( email ), packages ( title )'),
				supabaseClient.from('packages').select('*').order('start_date', { ascending: true }) // Sort packages
			]);

			if (bookingsRes.error) throw bookingsRes.error;
			setAllBookings(bookingsRes.data);

			if (packagesRes.error) throw packagesRes.error;
			setPackages(packagesRes.data);

		} catch (error) {
			showNotification(error.message, 'error');
		} finally {
			setLoading(false);
		}
	};

	const handleFormChange = (e) => {
		const { name, value } = e.target;
		setNewPkg(prev => ({ ...prev, [name]: name === 'price' || name === 'duration_days' ? Number(value) : value }));
	};

	const handleCreatePackage = async (e) => {
		e.preventDefault();
		if (!newPkg.title || !newPkg.price) {
			showNotification('Title and Price are required.', 'error');
			return;
		}
		try {
			const { error } = await supabaseClient.from('packages').insert(newPkg);
			if (error) throw error;
			showNotification('Package created successfully!', 'success');
			// Reset form
			setNewPkg({
				title: '',
				description: '',
				price: 500,
				duration_days: 7,
				image_url: 'https://placehold.co/600x400/111827/FFFFFF?text=Tour+Placeholder',
				start_date: getTodayDate()
			});
			fetchAdminData(); // Refresh list
		} catch (error) {
			showNotification('Error creating package: ' + error.message, 'error');
		}
	};

	const handleDeletePackage = async (packageId) => {
		// Custom confirm dialog replacement
		const confirmDelete = await new Promise(resolve => {
			const dialog = document.getElementById('confirmation-modal');
			document.getElementById('modal-text').textContent = 'Are you sure you want to remove this tour package? This action cannot be undone and will remove associated bookings.';
			document.getElementById('modal-confirm-btn').onclick = () => { dialog.close(); resolve(true); };
			document.getElementById('modal-cancel-btn').onclick = () => { dialog.close(); resolve(false); };
			dialog.showModal();
		});

		if (!confirmDelete) return;

		setLoading(true);
		try {
			const { error } = await supabaseClient
				.from('packages')
				.delete()
				.eq('id', packageId);

			if (error) throw error;
			showNotification('Package removed successfully!', 'success');
			fetchAdminData();
		} catch (error) {
			showNotification('Error removing package: ' + error.message, 'error');
		} finally {
			setLoading(false);
		}
	};

	if (loading) return <FullScreenLoader />;

	return (
		<div className="space-y-10">
			<h2 className="text-4xl font-extrabold text-teal-400 mb-6 border-b border-gray-700 pb-2 tracking-wide">
				Admin Control Panel
			</h2>

			{notification.text && (
				<Notification type={notification.type} text={notification.text} />
			)}

			{/* Grid Layout for Management */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

				{/* Section 1: Create New Package (Always spans 1 col) */}
				<div className="bg-gray-800 p-6 rounded-2xl shadow-2xl lg:col-span-1 border border-teal-500/50">
					<h3 className="text-3xl font-semibold text-teal-400 mb-6 flex items-center space-x-2">
						<Plus className="w-6 h-6" />
						<span>Create New Tour</span>
					</h3>
					<form onSubmit={handleCreatePackage} className="space-y-4">
						<FormInput name="title" label="Title" value={newPkg.title} onChange={handleFormChange} />
						<FormInput name="description" label="Description" value={newPkg.description} onChange={handleFormChange} type="textarea" />
						<FormInput name="price" label="Price ($)" value={newPkg.price} onChange={handleFormChange} type="number" min="0" />
						<FormInput name="duration_days" label="Duration (Days)" value={newPkg.duration_days} onChange={handleFormChange} type="number" min="1" />
						<FormInput
							name="start_date"
							label="Start Date"
							value={newPkg.start_date}
							onChange={handleFormChange}
							type="date"
							min={getTodayDate()}
						/>
						<FormInput name="image_url" label="Image URL" value={newPkg.image_url} onChange={handleFormChange} placeholder="https://placehold.co/600x400" />
						<button
							type="submit"
							className="w-full mt-4 flex items-center justify-center space-x-2 bg-teal-500 hover:bg-teal-600 text-gray-900 font-bold py-3 px-4 rounded-xl shadow-lg transition duration-200 transform hover:scale-[1.01] active:scale-[0.99]"
						>
							<Package className="w-5 h-5" />
							<span>Create Package</span>
						</button>
					</form>
				</div>

				{/* Section 2: Manage Packages (Spans 2 cols) */}
				<div className="bg-gray-800 p-6 rounded-2xl shadow-2xl lg:col-span-2 border border-gray-700">
					<h3 className="text-3xl font-semibold text-gray-200 mb-6 flex items-center space-x-3">
						<Package className="w-6 h-6 text-teal-400" />
						<span>Manage Tour Packages ({packages.length})</span>
					</h3>
					<div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2"> {/* Scrollable list */}
						{packages.length === 0 ? (
							<p className="text-gray-400 p-4 border border-dashed border-gray-700 rounded-lg text-center">No packages created yet.</p>
						) : (
							packages.map(pkg => (
								<div key={pkg.id} className="p-4 bg-gray-700 rounded-xl flex items-center justify-between shadow-md transition duration-200 hover:bg-gray-600/50">
									<img
										src={pkg.image_url || 'https://placehold.co/100x100?text=No+Img'}
										alt={pkg.title}
										className="w-20 h-20 rounded-lg object-cover mr-4 flex-shrink-0 border border-gray-600"
										onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/100x100?text=Bad+URL'; }}
									/>
									<div className="flex-grow min-w-0">
										<p className="text-lg font-bold text-teal-400 truncate">{pkg.title}</p>
										<p className="text-gray-300 text-sm flex items-center space-x-2 mt-1">
											<Calendar className="w-4 h-4 text-gray-400" />
											<span>{pkg.start_date ? new Date(pkg.start_date).toLocaleDateString() : 'N/A'} ({pkg.duration_days} Days)</span>
										</p>
										<p className="text-xl font-extrabold text-white mt-1">${pkg.price}</p>
									</div>
									<button
										onClick={() => handleDeletePackage(pkg.id)}
										className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-xl shadow transition duration-200 ml-4 flex-shrink-0"
									>
										<XCircle className="w-5 h-5" />
									</button>
								</div>
							))
						)}
					</div>
				</div>
			</div>

			{/* Section 3: All User Bookings (Full Width) */}
			<div className="bg-gray-800 p-6 rounded-2xl shadow-2xl border border-gray-700">
				<h3 className="text-3xl font-semibold text-gray-200 mb-6 flex items-center space-x-3">
					<Users className="w-6 h-6 text-teal-400" />
					<span>All User Bookings ({allBookings.length})</span>
				</h3>
				{allBookings.length === 0 ? (
					<p className="text-gray-400 p-4 border border-dashed border-gray-700 rounded-lg text-center">No bookings have been made yet.</p>
				) : (
					<div className="overflow-x-auto relative shadow-md rounded-lg">
						<table className="w-full text-left text-sm text-gray-400">
							<thead className="text-xs text-gray-200 uppercase bg-gray-700 sticky top-0">
								<tr>
									<th scope="col" className="py-3 px-6">User Email</th>
									<th scope="col" className="py-3 px-6">Package Title</th>
									<th scope="col" className="py-3 px-6">Booked On</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-gray-700">
								{allBookings.map((booking) => (
									<tr key={booking.id} className="bg-gray-800 border-b border-gray-700 hover:bg-gray-700/70 transition duration-150">
										<td className="py-4 px-6 font-medium text-gray-100 whitespace-nowrap">{booking.profiles?.email || 'N/A'}</td>
										<td className="py-4 px-6 text-teal-300 font-semibold">{booking.packages?.title || 'N/A'}</td>
										<td className="py-4 px-6">{new Date(booking.booking_date).toLocaleDateString()}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			{/* Custom Modal for Confirmation Dialog (Admin) */}
			<dialog id="confirmation-modal" className="bg-gray-800 p-6 rounded-xl shadow-2xl backdrop:bg-black/50 text-gray-100 border border-gray-700">
				<h4 className="text-xl font-bold text-red-400 mb-4">Confirm Action</h4>
				<p id="modal-text" className="text-gray-300 mb-6"></p>
				<div className="flex justify-end space-x-3">
					<button id="modal-cancel-btn" className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200">
						Cancel
					</button>
					<button id="modal-confirm-btn" className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200">
						Confirm
					</button>
				</div>
			</dialog>
		</div>
	);
};

/**
 * Reusable Components
 */

// Notification component
const Notification = ({ type, text }) => {
	const isError = type === 'error';
	const bgColor = isError ? 'bg-red-900 border-red-700' : 'bg-green-900 border-green-700';
	const textColor = isError ? 'text-red-200' : 'text-green-200';
	const Icon = isError ? XCircle : CheckCircle;

	return (
		<div className={`p-4 rounded-xl shadow-lg border-l-4 ${bgColor} ${textColor} flex items-center space-x-3`}>
			<Icon className="w-5 h-5 flex-shrink-0" />
			<p className="font-medium">{text}</p>
		</div>
	);
};

// A simple card to display package info
const PackageCard = ({ pkg, onBook, isBooked }) => (
	<div className={`bg-gray-800 rounded-xl shadow-xl overflow-hidden flex flex-col transition duration-300 ${isBooked ? 'border-4 border-green-500/50' : 'border border-gray-700 hover:shadow-teal-500/30 hover:shadow-2xl'}`}>
		<div className="relative">
			<img
				src={pkg.image_url || 'https://placehold.co/600x400/111827/FFFFFF?text=Tour+Image'}
				alt={pkg.title}
				className="w-full h-48 object-cover transition duration-300 hover:scale-[1.05]"
				onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/600x400/111827/FFFFFF?text=Image+Error'; }}
			/>
			{isBooked && (
				<span className="absolute top-3 right-3 bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg flex items-center space-x-1">
					<CheckCircle className="w-4 h-4" />
					<span>BOOKED</span>
				</span>
			)}
		</div>
		<div className="p-5 flex flex-col flex-grow">
			<h4 className="text-xl font-extrabold text-teal-400 mb-2">{pkg.title}</h4>
			<p className="text-gray-400 text-sm mb-4 line-clamp-2 flex-grow">{pkg.description || "A wonderful tour package with stunning sights and experiences."}</p>

			<div className="space-y-2 mb-4 text-sm">
				<div className="flex items-center space-x-2 text-gray-300">
					<Calendar className="w-4 h-4 text-teal-400" />
					<span className="font-semibold">{pkg.start_date ? new Date(pkg.start_date).toLocaleDateString() : 'No Date'}</span>
				</div>
				<div className="flex items-center space-x-2 text-gray-300">
					<Clock className="w-4 h-4 text-teal-400" />
					<span>{pkg.duration_days} Days</span>
				</div>
				<div className="flex items-center space-x-2 text-gray-300">
					<DollarSign className="w-4 h-4 text-teal-400" />
					<span className="text-xl font-bold text-white">${pkg.price}</span>
				</div>
			</div>

			<button
				onClick={() => onBook(pkg.id)}
				disabled={isBooked}
				className={`w-full font-bold py-3 px-4 rounded-xl shadow-lg transition duration-200 transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed ${
					isBooked ? 'bg-green-600 text-white' : 'bg-red-600 hover:bg-red-700 text-white'
				}`}
			>
				{isBooked ? 'Already Booked' : 'Book Now'}
			</button>
		</div>
	</div>
);

// Reusable form input
const FormInput = ({ label, name, type = 'text', placeholder, ...props }) => (
	<div className="space-y-1">
		<label className="block text-gray-300 font-semibold text-sm" htmlFor={name}>
			{label}
		</label>
		{type === 'textarea' ? (
			<textarea
				id={name}
				name={name}
				rows="3"
				placeholder={placeholder || ''}
				className="w-full px-4 py-2 border border-gray-600 rounded-lg bg-gray-700 text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-200 resize-none"
				{...props}
			></textarea>
		) : (
			<input
				id={name}
				name={name}
				type={type}
				placeholder={placeholder || ''}
				className="w-full px-4 py-2 border border-gray-600 rounded-lg bg-gray-700 text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-200"
				{...props}
			/>
		)}
	</div>
);

// Full-screen loading spinner
const FullScreenLoader = () => (
	<div className="fixed inset-0 bg-gray-900 bg-opacity-95 flex justify-center items-center z-50">
		<div className="flex flex-col items-center">
			<div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-teal-500 mb-4"></div>
			<p className="text-lg font-semibold text-teal-400">Loading Application...</p>
		</div>
	</div>
);

// NOTE: Removed the invalid, standalone CSS `:root` block here to fix the compilation error.
// The necessary global styles (like font-family and background) are handled in the main App component's useEffect hook.
const knowledgeBase: Record<string, string> = {
  // Donor topics
  'register donor': 'To register as a donor, click "Register" on the home page and select "Donor" as your role. Fill in your email, password, blood group, location, and availability status. Once registered, you\'ll be able to view blood requests from hospitals and patients in your area.',
  'donate blood': 'You can view active blood requests from patients and hospitals in your area. Go to your Donor Dashboard to see available requests and mark yourself as available when you can donate.',
  'blood group': 'Your blood group is essential for matching with patients in need. Common blood groups are: A+, A-, B+, B-, O+, O-, AB+, and AB-. You can update your blood group in your profile.',
  'donor profile': 'As a donor, you can manage your profile including blood group, location, contact information, and donation history. This helps hospitals and patients find compatible donors quickly.',

  // Hospital topics
  'hospital register': 'Click "Register" and select "Hospital" as your role. Provide your hospital details, location, and contact information. An admin will verify and approve your registration before you can manage blood stock.',
  'blood stock': 'Hospitals can manage their blood inventory through the "Blood Stock" section. Track available units of each blood type, update quantities, and monitor stock levels.',
  'manage inventory': 'Use the Hospital Dashboard to view and update your blood stock. Add or reduce units as blood is donated or used. Keep stock information current for accurate searching.',

  // Patient topics
  'search blood': 'Patients can search for blood by type and location. Go to "Search Blood" in your Patient Dashboard, select your needed blood type, and see nearby hospitals and donors with availability.',
  'request blood': 'Create a blood request by going to "My Requests" and clicking "New Request". Specify the blood type needed, urgency level, and your location. Donors and hospitals will be notified.',
  'emergency request': 'For urgent blood needs, create an emergency request with high urgency. This notifies matching donors and hospitals immediately in your area.',

  // Admin topics
  'admin dashboard': 'As an admin, you have access to the system-wide dashboard. You can approve hospital registrations, verify donors, view all blood requests, and manage system users.',
  'verify hospital': 'In the Admin Dashboard, go to "Hospitals" to see pending registrations. Review hospital details and approve or reject applications.',
  'verify donor': 'Go to "Donors" section in Admin Dashboard to verify donor registrations and manage user accounts.',

  // General topics
  'how to login': 'Use your registered email and password to log in. Select your role to access your personalized dashboard.',
  'reset password': 'Currently, you can contact support to reset your password. Use your registered email address.',
  'change role': 'Each account is assigned one role (Donor, Hospital, Patient, or Admin). To change roles, contact support.',
  'location based': 'The system uses the Haversine formula to calculate distances between donors, hospitals, and patients. Search results are sorted by proximity.',
  'notifications': 'You\'ll receive notifications for blood requests, approvals, and important updates. Check your Notifications page regularly.',

  // Default responses
  'default': 'I can help you with information about the Blood Bank Management System! Ask me about: registering as a donor, managing hospital inventory, searching for blood, creating requests, admin features, or general account help.'
};

function findBestMatch(userMessage: string): string {
  const message = userMessage.toLowerCase();
  
  for (const [key, value] of Object.entries(knowledgeBase)) {
    if (key !== 'default' && message.includes(key)) {
      return value;
    }
  }
  
  return knowledgeBase['default'];
}

async function* generateResponse(text: string) {
  // Simulate streaming by yielding chunks
  const chunkSize = 10;
  for (let i = 0; i < text.length; i += chunkSize) {
    yield text.slice(i, i + chunkSize);
    // Small delay to simulate network latency
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const userMessage = messages[messages.length - 1]?.content || '';
    
    // Get response from knowledge base
    const response = findBestMatch(userMessage);
    
    // Stream the response
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of generateResponse(response)) {
            controller.enqueue(new TextEncoder().encode(chunk));
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to process message',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

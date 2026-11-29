# Lesson icons for this course: lesson title -> icon spec (coordinates in [-1,1]^2, see app/js/path.js).
# Apply with:  python tools/insert_icons.py dynsys   (rewrites the "~ " line under each "### " lesson)
ICONS = {
# --- Dynamical systems and their solutions
"What Is a Dynamical System": "noaxes; text=ẋ=f(x); size=0.42",
"Existence and Uniqueness": "f=x>-0.9&&x<0.9?0.25/(1-x)-0.5:NaN; dash=0.9,-1,0.9,1",
"Flows, Orbits and Invariant Sets": "noaxes; text=φₜ; size=0.8",
# --- Flows on the line
"The Phase Line and Equilibria": "f=0.8*sin(3.14*x); arrow=-0.7,0,-0.3,0; arrow=0.7,0,0.3,0; hole=-1,0; pt=0,0; hole=1,0",
"Linearization and Potentials": "f=1.6*x^4-1.6*x^2+0.3; pt=-0.71,-0.1; pt=0.71,-0.1; hole=0,0.3",
"Population Models": "f=1.4/(1+9*exp(-5*(x+1)))-0.7; dash=-1,0.7,1,0.7",
# --- Bifurcations on the line
"Saddle-Node Bifurcation": "f=x<0.3?sqrt(0.3-x)*0.9:NaN; fd=x<0.3?-sqrt(0.3-x)*0.9:NaN; ax=0.3,0",
"Transcritical Bifurcation": "line=-1,0,0,0; dash=0,0,1,0; dash=-0.8,-0.8,0,0; line=0,0,0.8,0.8",
"Pitchfork Bifurcation": "line=-1,0,0,0; dash=0,0,1,0; f=x>0?0.9*sqrt(x):NaN; f=x>0?-0.9*sqrt(x):NaN",
"Imperfect Bifurcations and Catastrophes": "noaxes; f=x>0?0.9*x^1.5:NaN; f=x>0?-0.9*x^1.5:NaN; pt=0,0",
"Normal Forms and Genericity": "noaxes; text=β±x²; size=0.5",
# --- Flows on the circle
"Oscillators on the Circle": "noaxes; circle=0,0,0.75; arrow=0.53,-0.53,0.75,0; pt=0,0.75",
"Synchronization": "noaxes; circle=0,0,0.75; pt=0.53,0.53; pt=0.3,0.69; arrow=-0.53,-0.53,0.1,-0.75",
# --- Linear systems
"Linear Systems in the Plane": "noaxes; line=-0.9,0,0.9,0; line=0,-0.9,0,0.9; f=x>0.05?0.15/x:NaN; f=x<-0.05?-0.15/x:NaN",
"Classification by Trace and Determinant": "f=x^2*0.9; ax=0,0",
"The Matrix Exponential and Invariant Subspaces": "noaxes; text=eᴬᵗ; size=0.75",
# --- The phase plane
"Phase Portraits and Nullclines": "f=x^2-0.4; line=0.5,-1,0.5,1; pt=0.5,-0.15",
"Linearization and Hartman–Grobman": "noaxes; line=-0.9,0.4,0.9,-0.4; f=0.35*x^2*sign(x)*2; hole=0,0",
"Competition and Predator–Prey": "noaxes; ell=0,0,0.75,0.5; ell=0,0,0.45,0.3; pt=0,0",
"Conservative and Hamiltonian Systems": "noaxes; ell=-0.45,0,0.35,0.35; ell=0.45,0,0.35,0.35; ell=0,0,0.95,0.6; hole=0,0",
"Reversible Systems and the Pendulum": "noaxes; f=0.6*cos(1.57*x); f=-0.6*cos(1.57*x); hole=-1,0; hole=1,0; pt=0,0",
"Index Theory": "noaxes; circle=0,0,0.75; arrow=0.75,0,0.75,0.4; arrow=0,0.75,-0.4,0.75; arrow=-0.75,0,-0.75,-0.4; arrow=0,-0.75,0.4,-0.75",
"Lyapunov Functions and LaSalle's Principle": "f=0.8*x^2-0.6; pt=0,-0.6; arrow=-0.7,-0.2,-0.4,-0.45",
# --- Limit cycles
"Limit Cycles": "noaxes; circle=0,0,0.7; pt=0,0; arrow=0.3,0.1,0.45,0.35",
"Ruling Out Closed Orbits": "noaxes; circle=0,0,0.7; line=-0.75,-0.75,0.75,0.75",
"The Poincaré–Bendixson Theorem": "noaxes; circle=0,0,0.85; circle=0,0,0.35; ell=0,0,0.6,0.55",
"Liénard Systems and Relaxation Oscillations": "f=0.6*(x^3/0.6-x)*0.7; poly=-0.9,0.45,0.6,0.45; poly=0.9,-0.45,-0.6,-0.45",
"Weakly Nonlinear Oscillators": "f=0.8*exp(-0.8*(x+1))*sin(9*x)",
# --- Bifurcations in the plane
"Bifurcations of Equilibria in 2D": "noaxes; pt=-0.35,0; hole=0.35,0; arrow=-0.95,0,-0.5,0; arrow=0.95,0,0.5,0",
"Center Manifolds": "f=-0.8*x^2; arrow=0,0.9,0,0.4; arrow=0,-0.9,0,-0.4; pt=0,0",
"Normal Forms": "noaxes; text=z|z|²; size=0.55",
"The Hopf Bifurcation": "noaxes; circle=0.35,0,0.4; hole=0.35,0; pt=-0.6,0; line=-0.95,0,-0.05,0",
"The First Lyapunov Coefficient": "noaxes; text=ℓ₁; size=0.85",
"Global Bifurcations of Cycles": "noaxes; poly=0,0,0.5,0.5,0.9,0.2,0.7,-0.3,0.2,-0.3,0,0; hole=0,0",
"Poincaré Maps and Floquet Theory": "noaxes; ell=0,0,0.75,0.45; line=0.4,-0.1,1,-0.1; pt=0.75,-0.1",
"Quasiperiodicity and the Torus": "noaxes; ell=0,0,0.95,0.55; ell=0,0.05,0.4,0.15",
# --- One-dimensional maps
"Iteration and Cobwebs": "f=0.6*cos(2*x)+0.1; f=x; poly=-0.8,-0.8,-0.8,0.1,0.1,0.1,0.1,0.65,0.65,0.65",
"The Logistic Map": "f=1.8*(1-(x+1)/2)*(x+1)/2*1.6-0.9; f=x",
"Bifurcations of Maps": "line=-1,0,-0.1,0; f=x>-0.1?0.9*sqrt(x+0.1):NaN; f=x>-0.1?-0.9*sqrt(x+0.1):NaN",
"Lyapunov Exponents and Chaos": "f=0.12*exp(2.3*(x+1))-0.9",
"Period Three Implies Chaos": "noaxes; text=3; size=1",
"Universality and Renormalization": "noaxes; text=δ; size=1",
"The Tent and Hénon Maps": "noaxes; poly=-0.9,-0.8,0,0.8,0.9,-0.8",
"Bonus: Linear Discrete Models": "seq=0.15*1.25^n-0.9; N=9",
"Bonus: Julia Sets and the Mandelbrot Set": "noaxes; circle=0.15,0,0.5; circle=-0.6,0,0.25; circle=0.1,0.6,0.1; circle=0.1,-0.6,0.1",
# --- The Lorenz equations
"The Lorenz System": "noaxes; ell=-0.45,0,0.4,0.6; ell=0.45,0,0.4,0.6",
"Chaos on a Strange Attractor": "noaxes; ell=-0.45,0.05,0.35,0.55; ell=0.45,-0.05,0.35,0.55; ell=-0.45,0,0.25,0.4; ell=0.45,0,0.25,0.4",
"Rössler and Other Chaotic Systems": "noaxes; ell=0,-0.1,0.8,0.55; ell=0.05,-0.15,0.5,0.35; poly=0.6,0.2,0.75,0.85,0.4,0.6",
# --- Fractals and strange attractors
"Fractals and Fractal Dimension": "noaxes; line=-0.9,0.5,0.9,0.5; line=-0.9,0,-0.3,0; line=0.3,0,0.9,0; line=-0.9,-0.5,-0.7,-0.5; line=-0.5,-0.5,-0.3,-0.5; line=0.3,-0.5,0.5,-0.5; line=0.7,-0.5,0.9,-0.5",
"Strange Attractors": "noaxes; poly=-0.9,-0.3,-0.3,0.6,0.5,0.4,0.9,-0.2; poly=-0.8,-0.4,-0.3,0.5,0.45,0.3,0.85,-0.3",
"Bonus: Multifractals": "noaxes; bar=-0.8,-0.8,-0.8,0.6; bar=-0.3,-0.8,-0.3,-0.2; bar=0.3,-0.8,0.3,0.1; bar=0.8,-0.8,0.8,-0.5",
# --- Homoclinic chaos
"Invariant Manifolds and Homoclinic Tangles": "noaxes; f=0.6*sin(6*x)*exp(-1.5*(x+1)); line=-1,0,1,0; hole=-1,0",
"The Smale Horseshoe and Symbolic Dynamics": "noaxes; poly=-0.6,-0.8,-0.6,0.4,0,0.8,0.6,0.4,0.6,-0.8",
"The Melnikov Method": "noaxes; f=0.25*sin(5*x)+0.6*exp(-4*x^2); line=-1,0,1,0",
"Shilnikov's Theorem and Homoclinic Bifurcations": "noaxes; f=0.7*exp(-0.9*(x+1))*cos(10*x); hole=1,0",
# --- Bifurcations of codimension two
"Cusp and Bautin Points": "noaxes; f=x>0?0.9*x^1.5:NaN; f=x>0?-0.9*x^1.5:NaN; f=x<0?-0.9*x^2:NaN",
"The Bogdanov–Takens Bifurcation": "noaxes; f=x<0?0:NaN; f=0.5*x^2; f=x<0?-0.24*x^2*3:NaN; pt=0,0",
"Bonus: Fold–Hopf and Numerical Continuation": "noaxes; f=0.8*sin(2.2*x); pt=-0.71,-0.8; pt=0.71,0.8",
# --- Further topics
"Bonus: Hamiltonian Chaos and KAM Theory": "noaxes; ell=0,0,0.9,0.6; ell=0,0,0.6,0.4; circle=0.8,0,0.12; circle=-0.8,0,0.12",
"Bonus: Delay Differential Equations": "f=0.7*sin(4*x); dash=-0.4,-1,-0.4,1",
"Bonus: Controlling Chaos and Synchronization": "f=0.5*sin(7*x); f=0.5*sin(7*x+0.4)",
}

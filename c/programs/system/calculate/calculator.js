// Windows 93.11 achievements ("calculate.<name>", listed in
// 42/api/os/achievements/catalog.js). Outside Windows 93.11 nothing happens.
function achieve (method, id, arg) {
  try {
    var w = window
    while (w) {
      if (w.sys42 && w.sys42.achievements) return w.sys42.achievements[method]('calculate.' + id, arg)
      if (w === w.parent) break
      w = w.parent
    }
  } catch (e) {}
}

// the numbers with something to say (see checkEasterEggs)
var EASTER_EGGS = ['13', '20', '42', '52', '66', '67', '69', '86', '88', '101', '151', '420', '616', '666', '1337', '3000', '9000', '80085', '90210', '8008135', '8675309']

var Calculator = function () {

  // self-reference
  var calc = this

  // the two screens
  this.topScreen = document.getElementById('top')
  this.bottomScreen = document.getElementById('bottom')

  // the current expression, initialized
  this.expression = new Expression()

  // random startup parody value
  var bootNumbers = ['80085', '69', '420', '1337', '42', '5318008']
  this.currentNumber = bootNumbers[Math.floor(Math.random() * bootNumbers.length)]

  // whether the current calculation has been evaluated yet
  this.hasEvaluated = false

  this.justPressedZero = false

  this.SCREEN_SIZE = 15

  this.updateTopDisplay()
  this.updateBottomDisplay()

  this.useRad = true
  this.evalCount = 0

  // button press event handlers

  function pressNumber () {
    if (calc.hasEvaluated) {
      calc.reset()
    }

    var num = this.getAttribute('data-value')

    if (num === '3') {
      if (Math.random() > 0.4) {
        num = '2.999'
      } else {
        calc.topScreen.innerHTML = 'VALVE_TIME_OVERFLOW: 3 SKIPPED'
        achieve('unlock', 'valvetime')
        num = '4'
      }
    }

    if (num == '0' && !parseFloat(calc.currentNumber)) {
      calc.justPressedZero = true
    } else {
      calc.justPressedZero = false
    }

    if (calc.currentNumber.length < 17) {
      if (parseFloat(calc.currentNumber) || calc.currentNumber === '0.') {
        calc.currentNumber += num
      } else {
        calc.currentNumber = num
      }
    }

    calc.updateBottomDisplay()

    calc.hasEvaluated = false
  }

  function pressOperator () {
    if (typeof parseFloat(calc.currentNumber) === 'number' && !calc.hasEvaluated) {
      addNumber(calc.currentNumber)
    }

    calc.clearCurrentNumber()
    calc.updateBottomDisplay()
    calc.expression.pushOperator(this.getAttribute('data-operator'))
    calc.updateTopDisplay()
    calc.hasEvaluated = false
  }

  function pressParen () {
    if (parseFloat(calc.currentNumber) && !calc.hasEvaluated) {
      addNumber(calc.currentNumber)
    }

    calc.clearCurrentNumber()
    calc.updateBottomDisplay()
    calc.expression.pushParen(this.getAttribute('data-paren'))
    calc.updateTopDisplay()
    calc.hasEvaluated = false
  }

  function pressFunction () {
    if (calc.hasEvaluated) {
      calc.reset()
    }

    if (parseFloat(calc.currentNumber) && !calc.hasEvaluated) {
      addNumber(calc.currentNumber)
    }

    calc.clearCurrentNumber()
    calc.updateBottomDisplay()
    calc.expression.pushFunction(this.getAttribute('data-function'))
    calc.updateTopDisplay()
    calc.hasEvaluated = false
  }

  function pressCommand () {
    var command = this.getAttribute('data-command')

    switch (command) {
      case 'evaluate':
        calc.evalCount++
        if (calc.evalCount >= 7) {
          calc.currentNumber = 'PAY $19.95'
          calc.updateTopDisplay('SHAREWARE TRIAL LIMIT')
          calc.updateBottomDisplay()
          calc.hasEvaluated = true
          achieve('unlock', 'shareware')

          if (window.$alert) {
            window.$alert({
              title: 'CALC.EXE Evaluation Warning',
              msg: 'Your 7-day or 7-calculation free trial has expired.<br>Please mail a $19.95 check to jankenpopp to unlock multiplication.',
              img: '/c/sys/skins/w93/warning.png'
            })
          }
          return
        }

        if ((parseFloat(calc.currentNumber) || calc.justPressedZero) && !calc.hasEvaluated) {
          addNumber(calc.currentNumber)
          calc.clearCurrentNumber()
        }

        var result = calc.expression.evaluate(calc.useRad)

        if (!result) {
          var error = calc.expression.getError()
          calc.expression = new Expression()
          calc.updateTopDisplay(error)
          calc.currentNumber = 'ERROR'
          achieve('unlock', 'error')
        } else {
          calc.currentNumber = result
          achieve('unlock', 'first')
          if (result === 'HO SHI-') achieve('unlock', 'divzero')
          if (window.useFdivBug && calc.expression.getText().indexOf('&divide;') !== -1) achieve('unlock', 'fdivdivide')
          calc.updateTopDisplay(' =')
          calc.checkEasterEggs(result)
        }
        calc.updateBottomDisplay()
        calc.hasEvaluated = true
        break

      case 'clear':
        calc.reset()
        break

      case 'backspace':
        if (parseFloat(calc.currentNumber)) {
          if (calc.currentNumber.length > 1) {
            calc.currentNumber = calc.currentNumber.substr(0, calc.currentNumber.length - 1)
          } else if (calc.currentNumber.length === 1) {
            calc.currentNumber = '0'
          }
          calc.updateBottomDisplay()
        } else {
          calc.expression.removeLast()
          calc.updateTopDisplay()
        }
        break

      case 'degrad':
        if (calc.useRad) {
          calc.useRad = false
          document.getElementById('rad').className = 'inactive'
          document.getElementById('deg').className = ''
        } else {
          calc.useRad = true
          document.getElementById('deg').className = 'inactive'
          document.getElementById('rad').className = ''
        }
        break

      case 'flip':
        var screen = document.getElementById('screen')
        screen.classList.toggle('flipped')
        if (screen.classList.contains('flipped')) achieve('unlock', 'flip')
        break

      case 'fdiv':
        window.useFdivBug = !window.useFdivBug
        if (window.useFdivBug) achieve('unlock', 'fdiv')
        var statusEl = document.getElementById('fdiv-status')
        if (statusEl) {
          statusEl.textContent = window.useFdivBug ? 'ON' : 'OFF'
        }
        break
    }
  }

  function pressModifier () {
    var modifier = this.getAttribute('data-modifier')

    if (modifier === 'decimal') {
      if (calc.currentNumber.indexOf('.') === -1) {
        if (calc.currentNumber) {
          calc.currentNumber += '.'
        } else {
          calc.currentNumber = '0.'
        }
      }
    } else if (modifier === 'plusminus') {
      calc.currentNumber *= -1
    }

    calc.updateBottomDisplay()
  }

  function pressConstant () {
    if (parseFloat(calc.currentNumber) && !calc.hasEvaluated) {
      addNumber(calc.currentNumber)
    }

    calc.clearCurrentNumber()
    calc.updateBottomDisplay()
    var constant = this.getAttribute('data-constant')
    if (constant === 'gabe' || constant === 'steam') achieve('unlock', constant)
    calc.expression.pushConstant(constant)
    calc.updateTopDisplay()
    calc.hasEvaluated = false
  }

  function addNumber (number) {
    if (number < 0) {
      calc.expression.pushParen('(')
      calc.expression.pushNumber(number)
      calc.expression.pushParen(')')
    } else {
      calc.expression.pushNumber(number)
    }
  }

  // hook up the buttons to the event handlers

  var buttons = document.getElementsByTagName('button')

  for (var i = 0; i < buttons.length; i++) {
    var b = buttons[i]

    switch (b.className) {
      case 'number':
        b.addEventListener('click', pressNumber, false)
        break

      case 'operator':
        b.addEventListener('click', pressOperator, false)
        break

      case 'paren':
        b.addEventListener('click', pressParen, false)
        break

      case 'function':
        b.addEventListener('click', pressFunction, false)
        break

      case 'command':
        b.addEventListener('click', pressCommand, false)
        break

      case 'modifier':
        b.addEventListener('click', pressModifier, false)
        break

      case 'constant':
        b.addEventListener('click', pressConstant, false)
        break
    }
  }
}

// Konami code: the cheat everyone remembers, on the screen it was made for
;(function () {
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
  var at = 0
  document.addEventListener('keydown', function (e) {
    var k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key
    at = k === KONAMI[at] ? at + 1 : k === KONAMI[0] ? 1 : 0
    if (at < KONAMI.length) return
    at = 0
    achieve('unlock', 'konami')
    try { new Audio('/c/users/windows93/interface/sounds/KONAMI.ogg').play().catch(function () {}) } catch (err) {}
    var c = window.calc
    if (!c) return
    c.evalCount = 0 // the shareware trial starts over. Shh.
    c.expression = new Expression()
    c.currentNumber = '30'
    c.hasEvaluated = true
    c.updateTopDisplay('LIVES (TRIAL RESET) =')
    c.updateBottomDisplay()
  })
})()

Calculator.prototype = {
  updateBottomDisplay: function () {
    var number = String(this.currentNumber)

    if (!isNaN(number) && number.indexOf('.') === -1) {
      number += '.'
    }

    this.bottomScreen.innerHTML = number
  },

  updateTopDisplay: function (end) {
    if (typeof end === 'undefined') end = ''

    this.topScreen.innerHTML = this.expression.getText() + end
  },

  clearCurrentNumber: function () {
    this.currentNumber = '0'
    this.updateBottomDisplay()
  },

  reset: function () {
    this.expression = new Expression()
    this.hasEvaluated = false
    this.currentNumber = '0'
    this.justPressedZero = false
    this.bottomScreen.style.color = '#c3ff00'
    var calcEl = document.getElementById('calculator')
    if (calcEl) calcEl.style.filter = ''
    this.updateBottomDisplay()
    this.updateTopDisplay()
  },

  error: function (error) {
    this.reset()
    alert(error)
  },

  checkEasterEggs: function (result) {
    var rawResult = String(result)
    if (EASTER_EGGS.indexOf(rawResult) !== -1) {
      achieve('collect', 'eggs', rawResult)
      if (rawResult === '42') achieve('unlock', 'answer')
      if (rawResult === '1337') achieve('unlock', 'leet')
      if (rawResult === '9000') achieve('unlock', 'over9000')
      if (rawResult === '8675309') achieve('unlock', 'jenny')
    }

    if (rawResult === '007') {
      this.topScreen.innerHTML = 'License to kill'
    } else if (rawResult === '13') {
      this.bottomScreen.style.color = '#ff0000'
      this.topScreen.innerHTML = 'Friday the 13th'
    } else if (rawResult === '20') {
      this.bottomScreen.style.color = '#ffff00'
      this.topScreen.innerHTML = 'Nat 20! You crit!'
    } else if (rawResult === '42') {
      this.bottomScreen.style.color = '#ffff00'
      this.topScreen.innerHTML = 'The answer. What is the question?'
    } else if (rawResult === '52') {
      this.topScreen.innerHTML = 'Deck of cards or DC Comics?'
    } else if (rawResult === '66') {
      this.bottomScreen.style.color = '#ff0000'
      this.topScreen.innerHTML = 'Killing all Jedi.'
    } else if (rawResult === '67') {
      this.topScreen.innerHTML = '6! 7!'
    } else if (rawResult === '69') {
      this.topScreen.innerHTML = 'Nice!'
    } else if (rawResult === '86') {
      this.topScreen.innerHTML = 'Getting rid of...'
    } else if (rawResult === '88') {
      this.bottomScreen.style.color = '#ff0000'
      this.topScreen.innerHTML = 'Delorean hitting 88 MPH'
    } else if (rawResult === '101') {
      this.topScreen.innerHTML = 'Lotta Dalmations'
    } else if (rawResult === '151') {
      this.topScreen.innerHTML = 'Gotta catch em all!'
    } else if (rawResult === '420') {
      var calcEl = document.getElementById('calculator')
      this.bottomScreen.style.color = '#00ff00'
      if (calcEl) calcEl.style.filter = 'blur(1px) hue-rotate(110deg)'
      this.topScreen.innerHTML = 'SMOKE_WEED_EVERYDAY ='
    } else if (rawResult === '616') {
      this.topScreen.innerHTML = 'Traveling to Earth-616'
    } else if (rawResult === '666') {
      this.bottomScreen.style.color = '#ff0000'
      this.topScreen.innerHTML = 'HELL_DETECTED ='
    } else if (rawResult === '1337') {
      this.bottomScreen.style.color = '#00ff00'
      this.topScreen.innerHTML = 'Leet hacker skillz'
    } else if (rawResult === '3000') {
      this.topScreen.innerHTML = 'I love you 3000'
    } else if (rawResult === '9000') {
      this.topScreen.innerHTML = 'ITS OVER 9000!!!'
    } else if (rawResult === '80085') {
      this.topScreen.innerHTML = 'Boobs'
    } else if (rawResult === '90210') {
      this.topScreen.innerHTML = 'Beverly Hills'
    } else if (rawResult === '8008135') {
      this.topScreen.innerHTML = 'Boobies!'
    } else if (rawResult === '8675309') {
      this.topScreen.innerHTML = 'Jenny!'
    } else if (rawResult === '1189998819991197253') {
      this.topScreen.innerHTML = 'I have had a bit of a tumble'
    } else if (rawResult === '01189998819991197253') {
      this.topScreen.innerHTML = 'I have had a bit of a tumble'
    }
  }
}